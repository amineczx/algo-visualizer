import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { filter, of, switchMap } from 'rxjs';
import { AdminService } from '../../core/api/admin.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { ALGORITHM_LABELS, AdminQuestion, AdminQuiz, AlgorithmCode, QUESTION_TYPE_LABELS } from '../../core/models';
import { ToastService } from '../../core/notifications/toast.service';
import { ConfirmService } from '../../shared/components/confirm.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { IconComponent } from '../../shared/components/icon.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';
import { applyServerErrors, errorMessage } from '../../shared/forms/form-errors';
import { QuestionEditorComponent } from './question-editor.component';

/** /admin/quizzes/new and /admin/quizzes/:id: quiz details, then its questions. */
@Component({
  selector: 'app-admin-quiz-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, QuestionEditorComponent, EmptyStateComponent, SkeletonComponent, IconComponent],
  templateUrl: './admin-quiz-editor.component.html',
  styleUrl: './admin.scss',
})
export class AdminQuizEditorComponent {
  private readonly admin = inject(AdminService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  /** Route parameter: a quiz id, or absent on /admin/quizzes/new. */
  readonly id = input<string>();
  protected readonly quizId = computed(() => {
    const n = Number(this.id());
    return Number.isInteger(n) && n > 0 ? n : null;
  });

  protected readonly labels = ALGORITHM_LABELS;
  protected readonly typeLabels = QUESTION_TYPE_LABELS;
  protected readonly codes = Object.keys(ALGORITHM_LABELS) as AlgorithmCode[];
  protected readonly error = errorMessage;

  protected readonly quiz = rxResource({
    params: () => {
      const id = this.quizId();
      return id ? { id } : undefined;
    },
    stream: ({ params }) => this.admin.quiz(params.id),
  });
  protected readonly current = computed(() => (this.quiz.hasValue() ? this.quiz.value() : null));
  protected readonly questions = computed(() => [...(this.current()?.questions ?? [])].sort((a, b) => a.position - b.position));

  protected readonly form = inject(NonNullableFormBuilder).group({
    algorithmCode: ['BUBBLE_SORT' as AlgorithmCode, Validators.required],
    title: ['', [Validators.required, Validators.maxLength(200), Validators.pattern(/\S/)]],
    description: ['', Validators.maxLength(1000)],
  });
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);

  /** 'new' or the id of the question being edited; null when no editor is open. */
  protected readonly editing = signal<number | 'new' | null>(null);

  constructor() {
    effect(() => {
      const quiz = this.current();
      if (quiz) {
        untracked(() => this.form.reset({ algorithmCode: quiz.algorithmCode, title: quiz.title, description: quiz.description ?? '' }));
      }
    });
  }

  protected saveQuiz(): void {
    this.submitted.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const request = { algorithmCode: value.algorithmCode, title: value.title.trim(), description: value.description.trim() || undefined };
    const id = this.quizId();
    this.saving.set(true);
    (id ? this.admin.updateQuiz(id, request) : this.admin.createQuiz(request)).subscribe({
      next: (quiz) => {
        this.saving.set(false);
        this.submitted.set(false);
        if (id) {
          this.quiz.set(quiz);
          this.toasts.success('Quiz enregistré.');
        } else {
          this.toasts.success('Quiz créé. Ajoutez maintenant ses questions.');
          void this.router.navigate(['/admin/quizzes', quiz.id], { replaceUrl: true });
        }
      },
      error: (error: unknown) => {
        this.saving.set(false);
        const problem = toProblem(error);
        if (problem.status === 400) applyServerErrors(this.form, problem).forEach((m) => this.toasts.error(m));
        else if (problem.status !== 0 && problem.status < 500) this.toasts.error(problemMessage(problem));
      },
    });
  }

  protected onQuestionSaved(question: AdminQuestion): void {
    this.editing.set(null);
    this.quiz.update((quiz) => quiz && withQuestion(quiz, question));
  }

  protected deleteQuestion(question: AdminQuestion): void {
    this.confirm
      .confirm({ title: 'Supprimer cette question ?', message: `« ${question.prompt} » et ses choix seront supprimés.`, confirmLabel: 'Supprimer', danger: true })
      .pipe(
        filter(Boolean),
        switchMap(() => this.admin.deleteQuestion(question.id)),
        switchMap(() => of(question.id)),
      )
      .subscribe({
        next: (id) => {
          this.toasts.success('Question supprimée.');
          this.quiz.update((quiz) => quiz && { ...quiz, questions: quiz.questions.filter((q) => q.id !== id) });
        },
        error: (error: unknown) => this.toasts.error(problemMessage(toProblem(error))),
      });
  }

  protected sortedChoices(question: AdminQuestion) {
    return [...question.choices].sort((a, b) => a.position - b.position);
  }

  protected loadError(): string {
    const problem = toProblem(this.quiz.error());
    return problem.status === 404 ? "Ce quiz n'existe pas." : problemMessage(problem);
  }
}

function withQuestion(quiz: AdminQuiz, question: AdminQuestion): AdminQuiz {
  const exists = quiz.questions.some((q) => q.id === question.id);
  return { ...quiz, questions: exists ? quiz.questions.map((q) => (q.id === question.id ? question : q)) : [...quiz.questions, question] };
}
