import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AdminQuestion, AdminQuestionRequest, AdminQuiz, AdminQuizRequest, AdminUser, PageRequest, PageResponse } from '../models';
import { API_URL } from './api-url';
import { toHttpParams } from './http-params';

/** /api/admin: protected by ROLE_ADMIN on the back end (the adminGuard only hides the pages). */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly base = `${inject(API_URL)}/admin`;

  quizzes(page: PageRequest): Observable<PageResponse<AdminQuiz>> {
    return this.http.get<PageResponse<AdminQuiz>>(`${this.base}/quizzes`, { params: toHttpParams(page) });
  }

  quiz(id: number): Observable<AdminQuiz> {
    return this.http.get<AdminQuiz>(`${this.base}/quizzes/${id}`);
  }

  createQuiz(request: AdminQuizRequest): Observable<AdminQuiz> {
    return this.http.post<AdminQuiz>(`${this.base}/quizzes`, request);
  }

  updateQuiz(id: number, request: AdminQuizRequest): Observable<AdminQuiz> {
    return this.http.put<AdminQuiz>(`${this.base}/quizzes/${id}`, request);
  }

  deleteQuiz(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/quizzes/${id}`);
  }

  addQuestion(quizId: number, request: AdminQuestionRequest): Observable<AdminQuestion> {
    return this.http.post<AdminQuestion>(`${this.base}/quizzes/${quizId}/questions`, request);
  }

  /** Replaces the question and all its choices. */
  updateQuestion(id: number, request: AdminQuestionRequest): Observable<AdminQuestion> {
    return this.http.put<AdminQuestion>(`${this.base}/questions/${id}`, request);
  }

  deleteQuestion(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/questions/${id}`);
  }

  users(page: PageRequest): Observable<PageResponse<AdminUser>> {
    return this.http.get<PageResponse<AdminUser>>(`${this.base}/users`, { params: toHttpParams(page) });
  }

  setEnabled(id: string, enabled: boolean): Observable<AdminUser> {
    return this.http.patch<AdminUser>(`${this.base}/users/${id}/enabled`, { enabled });
  }
}
