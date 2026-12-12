import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Algorithm, AlgorithmCode } from '../models';
import { API_URL } from './api-url';

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

/**
 * Algorithm catalogue (reference data that never changes at runtime): loaded once, then shared by
 * every page through signals.
 */
@Injectable({ providedIn: 'root' })
export class AlgorithmService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  readonly algorithms = signal<readonly Algorithm[]>([]);
  readonly status = signal<LoadStatus>('idle');

  readonly byCode = computed(() => new Map(this.algorithms().map((a) => [a.code, a] as const)));

  /** Loads the catalogue if it is not loaded yet (or retries after an error). */
  load(): void {
    if (this.status() === 'loading' || this.status() === 'ready') {
      return;
    }
    this.status.set('loading');
    this.http.get<Algorithm[]>(`${this.apiUrl}/algorithms`).subscribe({
      next: (algorithms) => {
        this.algorithms.set(algorithms);
        this.status.set('ready');
      },
      error: () => this.status.set('error'),
    });
  }

  find(code: AlgorithmCode): Algorithm | undefined {
    return this.byCode().get(code);
  }
}
