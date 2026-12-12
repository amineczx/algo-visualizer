import { IsoInstant } from './common.model';

export type Role = 'USER' | 'ADMIN';

/** GET /api/auth/me */
export interface User {
  id: string;
  email: string;
  username: string;
  role: Role;
  createdAt: IsoInstant;
}

export interface RegisterRequest {
  email: string;
  username: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  /** seconds */
  expiresIn: number;
  /** seconds */
  refreshExpiresIn: number;
}

export interface UpdateProfileRequest {
  username: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/** Same rules as user/UserConstraints.java. */
export const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,30}$/;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;
export const PASSWORD_DIGIT_PATTERN = /\d/;
