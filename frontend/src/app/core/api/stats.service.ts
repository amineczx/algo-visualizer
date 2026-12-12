import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AlgorithmStats } from '../models';
import { API_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class StatsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  /** Public, aggregated in SQL by the back end. */
  algorithms(): Observable<AlgorithmStats[]> {
    return this.http.get<AlgorithmStats[]>(`${this.apiUrl}/stats/algorithms`);
  }
}
