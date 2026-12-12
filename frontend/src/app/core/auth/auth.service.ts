import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, firstValueFrom, map, of, shareReplay, switchMap, tap, throwError } from 'rxjs';
import { API_URL } from '../api/api-url';
import { AuthResponse, LoginRequest, RegisterRequest, User } from '../models';
import { TokenStorage } from './token-storage';

export type SessionStatus = 'unknown' | 'authenticated' | 'anonymous';

/** Authentication state (signals) and the calls of /api/auth. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly storage = inject(TokenStorage);

  /** In memory only: lost on reload, rebuilt from the refresh token. */
  private readonly accessToken = signal<string | null>(null);
  readonly user = signal<User | null>(null);
  readonly status = signal<SessionStatus>('unknown');

  readonly isAuthenticated = computed(() => this.user() !== null);
  readonly isAdmin = computed(() => this.user()?.role === 'ADMIN');

  /** Refresh in progress, shared by every request that hit a 401 meanwhile. */
  private refreshInFlight: Observable<string> | null = null;

  token(): string | null {
    return this.accessToken();
  }

  hasRefreshToken(): boolean {
    return this.storage.getRefreshToken() !== null;
  }

  /** The back end answers 201 with the created user (no tokens): the session is opened by a login. */
  register(request: RegisterRequest): Observable<User> {
    return this.http
      .post<User>(`${this.apiUrl}/auth/register`, request)
      .pipe(switchMap(() => this.login({ email: request.email, password: request.password })));
  }

  login(request: LoginRequest): Observable<User> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/auth/login`, request)
      .pipe(switchMap((response) => this.startSession(response)));
  }

  /**
   * Exchanges the refresh token for a new pair (the back end rotates it). Concurrent callers share
   * the same request: two refreshes with the same token would be seen as a reuse and revoke the session.
   */
  refresh(): Observable<string> {
    if (this.refreshInFlight) {
      return this.refreshInFlight;
    }
    const refreshToken = this.storage.getRefreshToken();
    if (!refreshToken) {
      return throwError(() => new HttpErrorResponse({ status: 401, statusText: 'No refresh token' }));
    }
    this.refreshInFlight = this.http.post<AuthResponse>(`${this.apiUrl}/auth/refresh`, { refreshToken }).pipe(
      tap((response) => this.storeTokens(response)),
      map((response) => response.accessToken),
      finalize(() => (this.refreshInFlight = null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.refreshInFlight;
  }

  loadCurrentUser(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/auth/me`).pipe(
      tap((user) => {
        this.user.set(user);
        this.status.set('authenticated');
      }),
    );
  }

  /** Called once before the first navigation (app initializer). Never rejects. */
  async restoreSession(): Promise<void> {
    if (!this.hasRefreshToken()) {
      this.status.set('anonymous');
      return;
    }
    try {
      await firstValueFrom(this.refresh().pipe(switchMap(() => this.loadCurrentUser())));
    } catch (error) {
      // a rejected token is forgotten; on a network error it is kept for a later attempt
      const rejected = error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403);
      this.clearSession(rejected);
    }
  }

  /** Revokes the refresh token on the server (best effort) and forgets the session locally. */
  logout(): Observable<void> {
    const refreshToken = this.storage.getRefreshToken();
    this.clearSession(true);
    if (!refreshToken) {
      return of(undefined);
    }
    return this.http.post<void>(`${this.apiUrl}/auth/logout`, { refreshToken }).pipe(
      map(() => undefined),
      catchError(() => of(undefined)),
    );
  }

  clearSession(forgetRefreshToken = true): void {
    this.accessToken.set(null);
    this.user.set(null);
    this.status.set('anonymous');
    if (forgetRefreshToken) {
      this.storage.clear();
    }
  }

  /** After a profile change. */
  updateUser(user: User): void {
    this.user.set(user);
  }

  private startSession(response: AuthResponse): Observable<User> {
    this.storeTokens(response);
    return this.loadCurrentUser();
  }

  private storeTokens(response: AuthResponse): void {
    this.accessToken.set(response.accessToken);
    this.storage.setRefreshToken(response.refreshToken);
  }
}
