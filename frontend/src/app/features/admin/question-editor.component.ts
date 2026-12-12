import { ChangeDetectionStrategy, Component, OnInit, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { AdminService } from '../../core/api/admin.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { AdminQuestion, MAX_CHOICES, MIN_CHOICES, QUESTION_TYPE_LABELS, QuestionType } from '../../core/models';
import { ToastService } from '../../core/notifications/toast.service';
import { IconComponent } from '../../shared/components/icon.component';
import { applyServerErrors, errorMessage } from '../../shared/forms/form-errors';
import { QuestionForm, choiceForm, questionForm, setCorrect, toQuestionRequest } from './question-form';

/** Creates or replaces a question and its choices (reactive form, exactly one correct answer). */
@Component({
  selector: 'app-question-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, IconComponent],
  templateUrl: './question-editor.component.html',
  styleUrl: './question-editor.component.scss',
})
export class QuestionEditorComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly admin = inject(AdminService);
  private readonly toasts = inject(ToastService);

  readonly quizId = input.required<number>();
  /** Absent: new question. */
  readonly question = input<AdminQuestion | null>(null);
  readonly saved = output<AdminQuestion>();
  readonly cancelled = output<void>();

  protected readonly types = Object.entries(QUESTION_TYPE_LABELS) as [QuestionType, string][];
  protected readonly max = MAX_CHOICES;
  protected readonly min = MIN_CHOICES;
  protected readonly error = errorMessage;
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  protected form!: QuestionForm;
  /** Unique prefix for ids and radio names when several editors exist. */
  protected uid = '';

  ngOnInit(): void {
    this.form = questionForm(this.fb, this.question() ?? undefined);
    this.uid = `q${this.question()?.id ?? 'new'}`;
  }

  protected get choices() {
    return this.form.controls.choices;
  }

  protected addChoice(): void {
    if (this.choices.length < MAX_CHOICES) this.choices.push(choiceForm(this.fb));
  }

  protected removeChoice(index: number): void {
    if (this.choices.length <= MIN_CHOICES) return;
    const wasCorrect = this.choices.at(index).controls.correct.value;
    this.choices.removeAt(index);
    if (wasCorrect) setCorrect(this.form, 0);
  }

  protected markCorrect(index: number): void {
    setCorrect(this.form, index);
  }

  protected choicesError(): string | null {
    if (!this.submitted() || !this.choices.errors) return null;
    if (this.choices.hasError('choiceCount')) return `Entre ${MIN_CHOICES} et ${MAX_CHOICES} choix.`;
    return 'Cochez exactement une bonne réponse.';
  }

  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const existing = this.question();
    const request = toQuestionRequest(this.form, existing?.position);
    this.saving.set(true);
    const call = existing ? this.admin.updateQuestion(existing.id, request) : this.admin.addQuestion(this.quizId(), request);
    call.subscribe({
      next: (question) => {
        this.saving.set(false);
        this.toasts.success(existing ? 'Question mise à jour.' : 'Question ajoutée.');
        this.saved.emit(question);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        const problem = toProblem(error);
        if (problem.status === 400) applyServerErrors(this.form, problem).forEach((m) => this.toasts.error(m));
        else if (problem.status !== 0 && problem.status < 500) this.toasts.error(problemMessage(problem));
      },
    });
  }
}
