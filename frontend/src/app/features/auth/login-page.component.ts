import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { safeReturnUrl } from '../../core/auth/auth.guards';
import { AuthService } from '../../core/auth/auth.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { ToastService } from '../../core/notifications/toast.service';
import { IconComponent } from '../../shared/components/icon.component';
import { applyServerErrors, errorMessage } from '../../shared/forms/form-errors';

@Component({
  selector: 'app-login-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, IconComponent],
  templateUrl: './login-page.component.html',
  styleUrl: './auth-page.scss',
})
export class LoginPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);

  /** Page asked before being sent to the login (query parameter, bound by the router). */
  readonly returnUrl = input<string>();

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly showPassword = signal(false);
  protected readonly error = errorMessage;

  protected submit(): void {
    this.submitted.set(true);
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    const { email, password } = this.form.getRawValue();
    this.auth.login({ email: email.trim(), password }).subscribe({
      next: (user) => {
        this.toasts.success(`Bienvenue, ${user.username} !`);
        void this.router.navigateByUrl(safeReturnUrl(this.returnUrl()));
      },
      error: (error: unknown) => {
        this.submitting.set(false);
        const problem = toProblem(error);
        if (problem.status === 400) {
          const rest = applyServerErrors(this.form, problem);
          if (rest.length) this.formError.set(rest.join(' '));
        } else if (problem.status === 429 && problem.retryAfterSeconds) {
          this.formError.set(`Trop de tentatives de connexion. Réessayez dans ${problem.retryAfterSeconds} s.`);
        } else if (problem.status !== 0 && problem.status < 500) {
          this.formError.set(problemMessage(problem));
        }
      },
    });
  }
}
