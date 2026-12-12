import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { adminGuard, authGuard, guestGuard, safeReturnUrl } from './auth.guards';
import { AuthService } from './auth.service';

const run = (guard: typeof authGuard, url = '/history') =>
  TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot));

describe('guards', () => {
  let auth: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    auth = TestBed.inject(AuthService);
  });

  const signIn = (role: 'USER' | 'ADMIN') =>
    auth.user.set({ id: 'u', email: 'a@b.c', username: 'a', role, createdAt: '' });

  it('authGuard sends visitors to the login page with the asked URL', () => {
    const result = run(authGuard) as UrlTree;
    expect(result.toString()).toBe('/login?returnUrl=%2Fhistory');
    signIn('USER');
    expect(run(authGuard)).toBe(true);
  });

  it('adminGuard lets only administrators in', () => {
    signIn('USER');
    expect((run(adminGuard, '/admin') as UrlTree).toString()).toBe('/');
    signIn('ADMIN');
    expect(run(adminGuard, '/admin')).toBe(true);
  });

  it('guestGuard keeps signed-in users away from login', () => {
    expect(run(guestGuard)).toBe(true);
    signIn('USER');
    expect((run(guestGuard) as UrlTree).toString()).toBe('/');
  });

  it('accepts only local return URLs', () => {
    expect(safeReturnUrl('/history?page=2')).toBe('/history?page=2');
    expect(safeReturnUrl('//evil.com')).toBe('/');
    expect(safeReturnUrl('https://evil.com')).toBe('/');
    expect(safeReturnUrl('/login')).toBe('/');
    expect(safeReturnUrl(undefined)).toBe('/');
  });
});
