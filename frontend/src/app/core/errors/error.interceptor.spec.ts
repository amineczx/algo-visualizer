import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ToastService } from '../notifications/toast.service';
import { errorInterceptor } from './error.interceptor';

describe('errorInterceptor', () => {
  let http: HttpTestingController;
  let client: HttpClient;
  let toasts: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
    toasts = TestBed.inject(ToastService);
  });

  it('shows a toast for network and server errors, and re-throws', () => {
    let failed = false;
    client.get('/api/x').subscribe({ error: () => (failed = true) });
    http.expectOne('/api/x').error(new ProgressEvent('error'));
    expect(failed).toBe(true);
    expect(toasts.toasts()[0].message).toContain('injoignable');
  });

  it('leaves business errors to the pages', () => {
    client.get('/api/y').subscribe({ error: () => undefined });
    http.expectOne('/api/y').flush({ status: 409 }, { status: 409, statusText: 'Conflict' });
    expect(toasts.toasts()).toEqual([]);
  });
});
