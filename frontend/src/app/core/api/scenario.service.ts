import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AlgorithmCode, PageRequest, PageResponse, Scenario, ScenarioRequest } from '../models';
import { API_URL } from './api-url';
import { toHttpParams } from './http-params';

@Injectable({ providedIn: 'root' })
export class ScenarioService {
  private readonly http = inject(HttpClient);
  private readonly base = `${inject(API_URL)}/scenarios`;

  mine(page: PageRequest): Observable<PageResponse<Scenario>> {
    return this.http.get<PageResponse<Scenario>>(this.base, { params: toHttpParams(page) });
  }

  gallery(algorithm: AlgorithmCode | null, page: PageRequest): Observable<PageResponse<Scenario>> {
    return this.http.get<PageResponse<Scenario>>(`${this.base}/public`, {
      params: toHttpParams({ ...page, algorithm: algorithm ?? undefined }),
    });
  }

  /** Public scenarios are readable without an account (shareable link). */
  get(id: number): Observable<Scenario> {
    return this.http.get<Scenario>(`${this.base}/${id}`);
  }

  create(request: ScenarioRequest): Observable<Scenario> {
    return this.http.post<Scenario>(this.base, request);
  }

  /** PUT replaces the whole scenario: rename and visibility changes resend the current data. */
  update(id: number, request: ScenarioRequest): Observable<Scenario> {
    return this.http.put<Scenario>(`${this.base}/${id}`, request);
  }

  patch(scenario: Scenario, changes: Partial<Pick<ScenarioRequest, 'title' | 'isPublic'>>): Observable<Scenario> {
    return this.update(scenario.id, {
      algorithmCode: scenario.algorithmCode,
      inputType: scenario.inputType,
      inputData: scenario.inputData,
      title: scenario.title,
      isPublic: scenario.isPublic,
      ...changes,
    });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
