import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

const tokens = (n: number) => ({ accessToken: `access-${n}`, refreshToken: `refresh-${n}`, tokenType: 'Bearer', expiresIn: 900 });
const user = { id: 'u1', email: 'a@b.c', username: 'alice', role: 'USER' as const, createdAt: '2026-01-01T00:00:00Z' };

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: AuthService;
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  afterEach(() => backend.verify());

  async function signIn(): Promise<void> {
    const done = firstValueFrom(auth.login({ email: 'a@b.c', password: 'secret123' }));
    const login = backend.expectOne('/api/auth/login');
    expect(login.request.headers.has('Authorization')).toBe(false);
    login.flush(tokens(1));
    backend.expectOne('/api/auth/me').flush(user);
    await done;
  }

  it('adds the access token to API calls only', async () => {
    await signIn();
    http.get('/api/runs/me').subscribe();
    http.get('https://example.com/x').subscribe();
    expect(backend.expectOne('/api/runs/me').request.headers.get('Authorization')).toBe('Bearer access-1');
    expect(backend.expectOne('https://example.com/x').request.headers.has('Authorization')).toBe(false);
  });

  it('refreshes once for concurrent 401s and replays every request', async () => {
    await signIn();
    const results: unknown[] = [];
    http.get('/api/runs/me').subscribe((r) => results.push(r));
    http.get('/api/scenarios').subscribe((r) => results.push(r));
    backend.expectOne('/api/runs/me').flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne('/api/scenarios').flush(null, { status: 401, statusText: 'Unauthorized' });

    const refresh = backend.expectOne('/api/auth/refresh');
    expect(refresh.request.body).toEqual({ refreshToken: 'refresh-1' });
    refresh.flush(tokens(2));

    const replays = backend.match((r) => r.url === '/api/runs/me' || r.url === '/api/scenarios');
    expect(replays.length).toBe(2);
    replays.forEach((r) => {
      expect(r.request.headers.get('Authorization')).toBe('Bearer access-2');
      r.flush({ ok: true });
    });
    expect(results).toEqual([{ ok: true }, { ok: true }]);
    expect(sessionStorage.getItem('av-refresh-token')).toBe('refresh-2');
  });

  it('logs out and goes to the login page, keeping the URL, when the refresh is rejected', async () => {
    await signIn();
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    let failed = false;
    http.get('/api/runs/me').subscribe({ error: () => (failed = true) });
    backend.expectOne('/api/runs/me').flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne('/api/auth/refresh').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(failed).toBe(true);
    expect(auth.isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem('av-refresh-token')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { returnUrl: '/' } });
  });

  it('lets a 401 through for anonymous visitors', () => {
    let status = 0;
    http.get('/api/runs/me').subscribe({ error: (e) => (status = e.status) });
    backend.expectOne('/api/runs/me').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(status).toBe(401);
  });
});
