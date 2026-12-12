import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ChangePasswordRequest, UpdateProfileRequest, User } from '../models';
import { API_URL } from './api-url';

/** /api/users/me: the account of the signed-in user. */
@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly base = `${inject(API_URL)}/users/me`;

  updateProfile(request: UpdateProfileRequest): Observable<User> {
    return this.http.patch<User>(this.base, request);
  }

  /** The back end revokes every refresh token of the account. */
  changePassword(request: ChangePasswordRequest): Observable<void> {
    return this.http.put<void>(`${this.base}/password`, request);
  }

  deleteAccount(): Observable<void> {
    return this.http.delete<void>(this.base);
  }
}
