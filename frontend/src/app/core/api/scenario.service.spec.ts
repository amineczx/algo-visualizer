import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Scenario } from '../models';
import { ScenarioService } from './scenario.service';

const scenario: Scenario = {
  id: 3, title: 'Old', algorithmCode: 'QUICK_SORT', inputType: 'ARRAY', inputData: [3, 1, 2, 5, 4], inputSize: 5,
  isPublic: false, ownerUsername: 'demo', createdAt: '', updatedAt: '',
};

describe('ScenarioService', () => {
  let http: HttpTestingController;
  let service: ScenarioService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(ScenarioService);
  });

  it('resends the whole scenario when only the visibility changes (PUT replaces)', () => {
    service.patch(scenario, { isPublic: true }).subscribe();
    const req = http.expectOne('/api/scenarios/3');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ algorithmCode: 'QUICK_SORT', inputType: 'ARRAY', inputData: [3, 1, 2, 5, 4], title: 'Old', isPublic: true });
  });

  it('filters the gallery by algorithm only when one is chosen', () => {
    service.gallery('DIJKSTRA', { page: 1, size: 12 }).subscribe();
    service.gallery(null, { page: 0 }).subscribe();
    expect(http.expectOne((r) => r.url === '/api/scenarios/public' && r.params.get('algorithm') === 'DIJKSTRA').request.params.get('page')).toBe('1');
    expect(http.expectOne((r) => r.url === '/api/scenarios/public' && !r.params.has('algorithm'))).toBeTruthy();
  });
});
