import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AlgorithmCode, AttemptRequest, AttemptResult, AttemptSummary, PageRequest, PageResponse, Quiz } from '../models';
import { API_URL } from './api-url';
import { toHttpParams } from './http-params';

@Injectable({ providedIn: 'root' })
export class QuizService {
  private readonly http = inject(HttpClient);
  private readonly base = `${inject(API_URL)}/quizzes`;

  /** Public; the correct answers are never sent. */
  list(algorithm: AlgorithmCode | null, page: PageRequest = { size: 50 }): Observable<PageResponse<Quiz>> {
    return this.http.get<PageResponse<Quiz>>(this.base, { params: toHttpParams({ ...page, algorithm: algorithm ?? undefined }) });
  }

  get(id: number): Observable<Quiz> {
    return this.http.get<Quiz>(`${this.base}/${id}`);
  }

  /** Corrected on the server: score, correct answer and explanation per question, updated progress. */
  submit(quizId: number, request: AttemptRequest): Observable<AttemptResult> {
    return this.http.post<AttemptResult>(`${this.base}/${quizId}/attempts`, request);
  }

  myAttempts(page: PageRequest): Observable<PageResponse<AttemptSummary>> {
    return this.http.get<PageResponse<AttemptSummary>>(`${this.base}/attempts/me`, { params: toHttpParams(page) });
  }
}
