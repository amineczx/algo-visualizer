import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RunService } from './run.service';

describe('RunService', () => {
  it('clamps the duration to what the back end accepts', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(RunService)
      .record({ algorithmCode: 'QUICK_SORT', inputSize: 10, comparisons: 30, swaps: 5, durationMs: 9_999_999.4 })
      .subscribe();
    expect(http.expectOne('/api/runs').request.body.durationMs).toBe(3_600_000);
  });

  it('sends the page parameters of the history', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(RunService).history({ page: 2, size: 20, sort: 'createdAt,desc' }).subscribe();
    expect(http.expectOne((r) => r.url === '/api/runs/me').request.params.toString()).toBe('page=2&size=20&sort=createdAt,desc');
  });
});
