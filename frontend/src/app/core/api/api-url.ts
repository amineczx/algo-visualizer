import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

/** Base URL of the REST API ("/api": same origin, proxied by `ng serve` and by nginx). */
export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: () => environment.apiUrl,
});
