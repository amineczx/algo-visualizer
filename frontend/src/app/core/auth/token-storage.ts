import { Injectable } from '@angular/core';

const REFRESH_KEY = 'av-refresh-token';

/**
 * Where the refresh token lives: sessionStorage. It survives a page reload (the session is restored
 * from it) but not the closing of the tab, and it is not shared between tabs. The access token is
 * never stored: it stays in memory (AuthService), so a reload always goes through /auth/refresh.
 *
 * Trade-off: any script running in the page can read sessionStorage, so an XSS flaw could steal the
 * refresh token (Angular escapes bindings by default, and the token is rotated and revocable). The
 * stronger alternative is an HttpOnly + Secure + SameSite=Strict cookie scoped to /api/auth, unreadable
 * by JavaScript; it needs the back end to set and read the cookie and a CSRF protection on refresh.
 */
@Injectable({ providedIn: 'root' })
export class TokenStorage {
  getRefreshToken(): string | null {
    try {
      return sessionStorage.getItem(REFRESH_KEY);
    } catch {
      return null;
    }
  }

  setRefreshToken(token: string): void {
    try {
      sessionStorage.setItem(REFRESH_KEY, token);
    } catch {
      // storage disabled: the session simply will not survive a reload
    }
  }

  clear(): void {
    try {
      sessionStorage.removeItem(REFRESH_KEY);
    } catch {
      // nothing to clear
    }
  }
}
