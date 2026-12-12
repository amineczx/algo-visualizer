import { AbstractControl, FormGroup, ValidationErrors, ValidatorFn } from '@angular/forms';
import { fieldErrors } from '../../core/errors/problem';
import { PASSWORD_DIGIT_PATTERN, PASSWORD_MAX, PASSWORD_MIN, ProblemDetail, USERNAME_PATTERN } from '../../core/models';

/** Same rules as the back end (UserConstraints + PasswordPolicy): 8-72 characters, 72 bytes max, one digit. */
export const passwordValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = String(control.value ?? '');
  if (!value) return null;
  if (value.length < PASSWORD_MIN || value.length > PASSWORD_MAX || new TextEncoder().encode(value).length > PASSWORD_MAX) {
    return { passwordLength: true };
  }
  return PASSWORD_DIGIT_PATTERN.test(value) ? null : { passwordDigit: true };
};

export const usernameValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = String(control.value ?? '');
  return !value || USERNAME_PATTERN.test(value) ? null : { username: true };
};

const MESSAGES: Readonly<Record<string, string>> = {
  required: 'Ce champ est obligatoire.',
  email: 'Adresse e-mail invalide.',
  passwordLength: 'Entre 8 et 72 caractères.',
  passwordDigit: 'Doit contenir au moins un chiffre.',
  username: '3 à 30 caractères : lettres, chiffres ou _.',
  maxlength: 'Texte trop long.',
  minlength: 'Texte trop court.',
  mismatch: 'Les deux valeurs ne correspondent pas.',
};

/**
 * Message of the first error of a control, once the user has touched it (or submitted the form).
 * `server` errors carry their own message, set from the ProblemDetail by applyServerErrors.
 */
export function errorMessage(control: AbstractControl | null, submitted = false): string | null {
  if (!control || !control.errors || !(control.touched || control.dirty || submitted)) {
    return null;
  }
  const [key, value] = Object.entries(control.errors)[0];
  if (key === 'server' && typeof value === 'string') return value;
  return MESSAGES[key] ?? 'Valeur invalide.';
}

/**
 * Puts the field errors of a 400 ProblemDetail on the matching controls (`server` error). Returns
 * the messages that match no control, to be shown at the top of the form.
 */
export function applyServerErrors(form: FormGroup, problem: ProblemDetail): string[] {
  const unmatched: string[] = [];
  for (const [field, message] of Object.entries(fieldErrors(problem))) {
    const control = form.get(field);
    if (control) {
      control.setErrors({ ...(control.errors ?? {}), server: message });
      control.markAsTouched();
    } else {
      unmatched.push(message);
    }
  }
  return unmatched;
}
