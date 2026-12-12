import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AlgorithmService } from './algorithm.service';

describe('AlgorithmService', () => {
  it('loads the catalogue once and allows a retry after an error', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    const service = TestBed.inject(AlgorithmService);

    service.load();
    service.load();
    http.expectOne('/api/algorithms').flush('boom', { status: 500, statusText: 'Server Error' });
    expect(service.status()).toBe('error');

    service.load();
    http.expectOne('/api/algorithms').flush([{ code: 'DIJKSTRA', name: 'Dijkstra' }]);
    expect(service.status()).toBe('ready');
    expect(service.find('DIJKSTRA')?.name).toBe('Dijkstra');
    service.load();
    http.verify();
  });
});
