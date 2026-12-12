import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { API_URL } from '../api/api-url';
import { ToastService } from '../notifications/toast.service';
import { AuthService } from './auth.service';

/** Endpoints that carry their own credential (password or refresh token): no bearer, no retry. */
const AUTH_ENDPOINTS = /\/auth\/(login|register|refresh|logout)$/;

function withToken<T>(request: HttpRequest<T>, token: string): HttpRequest<T> {
  return request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

/**
 * Adds the access token to API calls. On a 401, refreshes the tokens once (concurrent requests wait
 * for the same refresh, see AuthService.refresh) and replays the request with the new token. If the
 * refresh is rejected, the session is closed and the user is sent to the login page, the current URL
 * being kept to come back after signing in.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const apiUrl = inject(API_URL);
  const router = inject(Router);
  const toasts = inject(ToastService);

  if (!request.url.startsWith(apiUrl) || AUTH_ENDPOINTS.test(request.url)) {
    return next(request);
  }

  const token = auth.token();
  return next(token ? withToken(request, token) : request).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || !auth.hasRefreshToken()) {
        return throwError(() => error);
      }
      return auth.refresh().pipe(
        catchError((refreshError: unknown) => {
          if (refreshError instanceof HttpErrorResponse && (refreshError.status === 401 || refreshError.status === 403)) {
            auth.clearSession();
            toasts.info('Votre session a expiré, reconnectez-vous.');
            const returnUrl = router.url.startsWith('/login') ? undefined : router.url;
            void router.navigate(['/login'], { queryParams: { returnUrl } });
          }
          return throwError(() => error);
        }),
        switchMap((newToken) => next(withToken(request, newToken))),
      );
    }),
  );
};
