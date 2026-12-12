import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SCENARIO_TITLE_MAX } from '../../core/models';
import { errorMessage } from '../forms/form-errors';

export interface ScenarioDialogData {
  heading: string;
  submitLabel: string;
  title: string;
  isPublic: boolean;
  /** Rename only: the visibility is not asked. */
  showVisibility: boolean;
}

export interface ScenarioDialogResult {
  title: string;
  isPublic: boolean;
}

/** Title (+ visibility) of a scenario, used to save one and to rename it. */
@Component({
  selector: 'app-scenario-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <form class="dialog" [formGroup]="form" (ngSubmit)="submit()" aria-labelledby="scenario-dialog-title" novalidate>
      <h2 id="scenario-dialog-title">{{ data.heading }}</h2>
      <div class="field">
        <label for="scenario-title">Titre</label>
        <input id="scenario-title" class="input" formControlName="title" [maxlength]="max"
               aria-describedby="scenario-title-error" [attr.aria-invalid]="!!error(form.controls.title, submitted())" />
        @if (error(form.controls.title, submitted()); as message) {
          <p class="error" id="scenario-title-error">{{ message }}</p>
        }
      </div>
      @if (data.showVisibility) {
        <label class="check">
          <input type="checkbox" formControlName="isPublic" />
          <span>Public : visible dans la galerie et partageable par lien</span>
        </label>
      }
      <div class="actions">
        <button type="button" class="btn" (click)="ref.close()">Annuler</button>
        <button type="submit" class="btn btn-primary">{{ data.submitLabel }}</button>
      </div>
    </form>
  `,
  styleUrl: '../components/dialog.scss',
})
export class ScenarioDialogComponent {
  protected readonly data = inject<ScenarioDialogData>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<ScenarioDialogResult>>(DialogRef);
  protected readonly max = SCENARIO_TITLE_MAX;
  protected readonly submitted = signal(false);
  protected readonly error = errorMessage;

  protected readonly form = inject(NonNullableFormBuilder).group({
    title: [this.data.title, [Validators.required, Validators.maxLength(SCENARIO_TITLE_MAX), Validators.pattern(/\S/)]],
    isPublic: [this.data.isPublic],
  });

  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid) return;
    const { title, isPublic } = this.form.getRawValue();
    this.ref.close({ title: title.trim(), isPublic });
  }
}
