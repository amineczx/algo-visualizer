/**
 * Shapes shared by every endpoint. The back end serialises with `non_null` inclusion:
 * a null Java field is ABSENT from the JSON, hence the optional (`?`) properties below.
 */

/** ISO-8601 instant, e.g. "2026-12-12T10:15:30Z". */
export type IsoInstant = string;

/** Spring page, see common/web/PageResponse.java. */
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface PageRequest {
  page?: number;
  size?: number;
  /** e.g. "createdAt,desc"; each endpoint accepts an allow-list of properties. */
  sort?: string;
}

export interface FieldError {
  field: string;
  message: string;
}

/** RFC 7807 error body produced by GlobalExceptionHandler. */
export interface ProblemDetail {
  type?: string;
  title?: string;
  status: number;
  detail?: string;
  instance?: string;
  /** Present on 400 validation errors. */
  errors?: FieldError[];
  /** Present on 429 (login rate limit). */
  retryAfterSeconds?: number;
}
