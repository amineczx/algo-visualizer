import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { ProfileService } from '../../core/api/profile.service';
import { AuthService } from '../../core/auth/auth.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { ToastService } from '../../core/notifications/toast.service';
import { ConfirmService } from '../../shared/components/confirm.service';
import { IconComponent } from '../../shared/components/icon.component';
import { applyServerErrors, errorMessage, passwordValidator, usernameValidator } from '../../shared/forms/form-errors';

function samePasswords(group: AbstractControl): ValidationErrors | null {
  const next = group.get('newPassword')?.value;
  const confirm = group.get('confirmPassword');
  if (confirm && confirm.value && next !== confirm.value) {
    confirm.setErrors({ ...(confirm.errors ?? {}), mismatch: true });
  } else if (confirm?.hasError('mismatch')) {
    const rest = { ...confirm.errors };
    delete rest['mismatch'];
    confirm.setErrors(Object.keys(rest).length ? rest : null);
  }
  return null;
}

@Component({
  selector: 'app-profile-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, ReactiveFormsModule, IconComponent],
  templateUrl: './profile-page.component.html',
  styleUrl: './profile-page.component.scss',
})
export class ProfilePageComponent {
  private readonly profile = inject(ProfileService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly auth = inject(AuthService);
  protected readonly error = errorMessage;

  // ---------------------------------------------------------------- username
  protected readonly usernameForm = this.fb.group({
    username: [this.auth.user()?.username ?? '', [Validators.required, usernameValidator]],
  });
  protected readonly usernameSubmitted = signal(false);
  protected readonly savingUsername = signal(false);

  protected saveUsername(): void {
    this.usernameSubmitted.set(true);
    const username = this.usernameForm.getRawValue().username.trim();
    if (this.usernameForm.invalid || username === this.auth.user()?.username) return;
    this.savingUsername.set(true);
    this.profile.updateProfile({ username }).subscribe({
      next: (user) => {
        this.savingUsername.set(false);
        this.auth.updateUser(user);
        this.usernameForm.reset({ username: user.username });
        this.usernameSubmitted.set(false);
        this.toasts.success("Nom d'utilisateur mis à jour.");
      },
      error: (error: unknown) => {
        this.savingUsername.set(false);
        this.handleFormError(error, () => this.usernameForm.controls.username, (p) => applyServerErrors(this.usernameForm, p));
      },
    });
  }

  // ---------------------------------------------------------------- password
  protected readonly passwordForm = this.fb.group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, passwordValidator]],
      confirmPassword: ['', Validators.required],
    },
    { validators: samePasswords },
  );
  protected readonly passwordSubmitted = signal(false);
  protected readonly savingPassword = signal(false);

  protected savePassword(): void {
    this.passwordSubmitted.set(true);
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    const { currentPassword, newPassword } = this.passwordForm.getRawValue();
    const email = this.auth.user()?.email ?? '';
    this.savingPassword.set(true);
    this.profile
      .changePassword({ currentPassword, newPassword })
      // every refresh token is revoked by the back end: sign in again to keep the session
      .pipe(switchMap(() => this.auth.login({ email, password: newPassword })))
      .subscribe({
        next: () => {
          this.savingPassword.set(false);
          this.passwordForm.reset();
          this.passwordSubmitted.set(false);
          this.toasts.success('Mot de passe modifié. Vos autres sessions ont été déconnectées.');
        },
        error: (error: unknown) => {
          this.savingPassword.set(false);
          this.handleFormError(error, () => this.passwordForm.controls.currentPassword, (p) => applyServerErrors(this.passwordForm, p));
        },
      });
  }

  // ---------------------------------------------------------------- delete account
  protected readonly deleteConfirmation = signal('');
  protected readonly deleting = signal(false);
  /** First confirmation: type the username. Second: the dialog. */
  protected readonly canDelete = computed(() => this.deleteConfirmation() === this.auth.user()?.username);

  protected onDeleteInput(event: Event): void {
    this.deleteConfirmation.set((event.target as HTMLInputElement).value);
  }

  protected deleteAccount(): void {
    if (!this.canDelete()) return;
    this.confirm
      .confirm({
        title: 'Supprimer définitivement votre compte ?',
        message: 'Vos scénarios, exécutions, tentatives de quiz et votre progression seront effacés. Cette action est irréversible.',
        confirmLabel: 'Supprimer mon compte',
        danger: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.deleting.set(true);
          return this.profile.deleteAccount();
        }),
      )
      .subscribe({
        next: () => {
          this.auth.clearSession();
          this.toasts.info('Votre compte a été supprimé.');
          void this.router.navigateByUrl('/');
        },
        error: (error: unknown) => {
          this.deleting.set(false);
          this.toasts.error(problemMessage(toProblem(error)));
        },
      });
  }

  /** 400: field errors; 409 (username taken): on the field; anything else: toast. */
  private handleFormError(error: unknown, conflictControl: () => AbstractControl, apply: (p: ReturnType<typeof toProblem>) => string[]): void {
    const problem = toProblem(error);
    if (problem.status === 400) {
      apply(problem).forEach((m) => this.toasts.error(m));
    } else if (problem.status === 409) {
      conflictControl().setErrors({ server: problemMessage(problem) });
    } else if (problem.status !== 0 && problem.status < 500) {
      this.toasts.error(problemMessage(problem));
    }
  }
}
