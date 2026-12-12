import { HttpErrorResponse } from '@angular/common/http';
import { FieldError, ProblemDetail } from '../models';
import { translateMessage } from './messages';

/** Normalises any HTTP failure into a ProblemDetail (status 0 = server unreachable). */
export function toProblem(error: unknown): ProblemDetail {
  if (error instanceof HttpErrorResponse) {
    const body: unknown = error.error;
    if (body && typeof body === 'object' && 'status' in body) {
      return body as ProblemDetail;
    }
    return { status: error.status, title: error.statusText || undefined, detail: fallbackMessage(error.status) };
  }
  return { status: 0, detail: fallbackMessage(0) };
}

export function fallbackMessage(status: number): string {
  if (status === 0) return 'Le serveur est injoignable. Vérifiez votre connexion.';
  if (status === 401) return 'Votre session a expiré, reconnectez-vous.';
  if (status === 403) return "Vous n'avez pas accès à cette ressource.";
  if (status === 404) return 'Ressource introuvable.';
  if (status === 429) return 'Trop de tentatives, réessayez dans un instant.';
  if (status >= 500) return 'Erreur du serveur, réessayez plus tard.';
  return 'La requête a échoué.';
}

/** User-facing message: the detail sent by the server when there is one. */
export function problemMessage(problem: ProblemDetail): string {
  return problem.detail ? translateMessage(problem.detail) : fallbackMessage(problem.status);
}

/** Server validation errors indexed by field name ("answers[0].choiceId" stays as is). */
export function fieldErrors(problem: ProblemDetail): Record<string, string> {
  const errors: Record<string, string> = {};
  (problem.errors ?? []).forEach((e: FieldError) => {
    errors[e.field] ??= translateMessage(e.message);
  });
  return errors;
}
