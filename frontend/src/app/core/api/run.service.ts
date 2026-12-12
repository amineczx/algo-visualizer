import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PageRequest, PageResponse, Run, RunRequest } from '../models';
import { API_URL } from './api-url';
import { toHttpParams } from './http-params';

/** Longest duration accepted by the back end (1 hour). */
export const MAX_RUN_DURATION_MS = 3_600_000;

@Injectable({ providedIn: 'root' })
export class RunService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  /** Open to visitors; when signed in, the auth interceptor adds the token and the run counts for progress. */
  record(run: RunRequest): Observable<Run> {
    return this.http.post<Run>(`${this.apiUrl}/runs`, {
      ...run,
      durationMs: Math.min(MAX_RUN_DURATION_MS, Math.max(0, Math.round(run.durationMs))),
    });
  }

  history(page: PageRequest): Observable<PageResponse<Run>> {
    return this.http.get<PageResponse<Run>>(`${this.apiUrl}/runs/me`, { params: toHttpParams(page) });
  }
}
