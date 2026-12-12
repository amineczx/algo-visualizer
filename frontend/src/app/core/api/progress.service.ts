import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Leaderboard, LeaderboardPeriod, Progress } from '../models';
import { API_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  mine(): Observable<Progress> {
    return this.http.get<Progress>(`${this.apiUrl}/progress/me`);
  }

  leaderboard(period: LeaderboardPeriod): Observable<Leaderboard> {
    return this.http.get<Leaderboard>(`${this.apiUrl}/leaderboard`, { params: { period } });
  }
}
