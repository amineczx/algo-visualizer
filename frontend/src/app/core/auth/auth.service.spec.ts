import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

const user = { id: 'u1', email: 'a@b.c', username: 'alice', role: 'ADMIN' as const, createdAt: '2026-01-01T00:00:00Z' };

describe('AuthService', () => {
  let backend: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  it('is anonymous at startup without refresh token', async () => {
    await auth.restoreSession();
    expect(auth.status()).toBe('anonymous');
    backend.expectNone('/api/auth/refresh');
  });

  it('restores the session from the refresh token', async () => {
    sessionStorage.setItem('av-refresh-token', 'r1');
    const restoring = auth.restoreSession();
    backend.expectOne('/api/auth/refresh').flush({ accessToken: 'a2', refreshToken: 'r2', tokenType: 'Bearer', expiresIn: 900 });
    await Promise.resolve();
    backend.expectOne('/api/auth/me').flush(user);
    await restoring;
    expect(auth.user()?.username).toBe('alice');
    expect(auth.isAdmin()).toBe(true);
    expect(auth.token()).toBe('a2');
    expect(sessionStorage.getItem('av-refresh-token')).toBe('r2');
  });

  it('forgets a rejected refresh token but keeps it on a network error', async () => {
    sessionStorage.setItem('av-refresh-token', 'r1');
    let restoring = auth.restoreSession();
    backend.expectOne('/api/auth/refresh').flush(null, { status: 0, statusText: 'Unknown Error' });
    await restoring;
    expect(sessionStorage.getItem('av-refresh-token')).toBe('r1');

    restoring = auth.restoreSession();
    backend.expectOne('/api/auth/refresh').flush(null, { status: 401, statusText: 'Unauthorized' });
    await restoring;
    expect(sessionStorage.getItem('av-refresh-token')).toBeNull();
    expect(auth.status()).toBe('anonymous');
  });

  it('revokes the refresh token on logout', () => {
    sessionStorage.setItem('av-refresh-token', 'r1');
    auth.logout().subscribe();
    expect(backend.expectOne('/api/auth/logout').request.body).toEqual({ refreshToken: 'r1' });
    expect(sessionStorage.getItem('av-refresh-token')).toBeNull();
  });
});
