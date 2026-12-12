import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../notifications/toast.service';
import { fallbackMessage } from './problem';

/**
 * Network failures and server errors (5xx) are reported once, here, as a toast. Business errors
 * (400, 403, 404, 409) are left to the pages, which show them next to the right field or as an
 * empty state. The error is always re-thrown.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toasts = inject(ToastService);
  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && (error.status === 0 || error.status >= 500)) {
        toasts.error(fallbackMessage(error.status));
      }
      return throwError(() => error);
    }),
  );
};
