import { ChangeDetectionStrategy, Component, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { QuizService } from '../../core/api/quiz.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { ALGORITHM_LABELS, AttemptResult, QUESTION_TYPE_LABELS, QuizQuestion } from '../../core/models';
import { ToastService } from '../../core/notifications/toast.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { IconComponent } from '../../shared/components/icon.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';

/**
 * Plays a quiz one question at a time; the answers are sent together at the end and corrected by the
 * server (the client never knows the right answers before submitting).
 */
@Component({
  selector: 'app-quiz-play-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EmptyStateComponent, SkeletonComponent, IconComponent],
  templateUrl: './quiz-play-page.component.html',
  styleUrl: './quiz.scss',
})
export class QuizPlayPageComponent {
  private readonly quizzes = inject(QuizService);
  private readonly toasts = inject(ToastService);
  protected readonly auth = inject(AuthService);

  /** Route parameter :id. */
  readonly id = input.required({ transform: numberAttribute });

  protected readonly invalidId = computed(() => Number.isNaN(this.id()));
  protected readonly labels = ALGORITHM_LABELS;
  protected readonly typeLabels = QUESTION_TYPE_LABELS;

  protected readonly quiz = rxResource({
    params: () => (Number.isNaN(this.id()) ? undefined : { id: this.id() }),
    stream: ({ params }) => this.quizzes.get(params.id),
  });
  protected readonly current = computed(() => (this.quiz.hasValue() ? this.quiz.value() : null));
  protected readonly questions = computed<QuizQuestion[]>(() =>
    [...(this.current()?.questions ?? [])].sort((a, b) => a.position - b.position),
  );

  protected readonly index = signal(0);
  /** questionId -> choiceId */
  protected readonly answers = signal<Record<number, number>>({});
  protected readonly submitting = signal(false);
  protected readonly result = signal<AttemptResult | null>(null);

  protected readonly question = computed(() => this.questions()[this.index()] ?? null);
  protected readonly isLast = computed(() => this.index() === this.questions().length - 1);
  protected readonly answeredCount = computed(() => Object.keys(this.answers()).length);
  protected readonly progress = computed(() => {
    const total = this.questions().length;
    return total ? Math.round((this.answeredCount() / total) * 100) : 0;
  });
  protected readonly selected = computed(() => {
    const q = this.question();
    return q ? (this.answers()[q.id] ?? null) : null;
  });

  protected choose(questionId: number, choiceId: number): void {
    this.answers.update((a) => ({ ...a, [questionId]: choiceId }));
  }

  protected next(): void {
    if (!this.isLast()) this.index.update((i) => i + 1);
  }

  protected previous(): void {
    if (this.index() > 0) this.index.update((i) => i - 1);
  }

  protected submit(): void {
    const quiz = this.current();
    if (!quiz || this.submitting()) return;
    this.submitting.set(true);
    const answers = Object.entries(this.answers()).map(([questionId, choiceId]) => ({ questionId: Number(questionId), choiceId }));
    this.quizzes.submit(quiz.id, { answers }).subscribe({
      next: (result) => {
        this.submitting.set(false);
        this.result.set(result);
        window.scrollTo?.({ top: 0 });
      },
      error: (error: unknown) => {
        this.submitting.set(false);
        const problem = toProblem(error);
        if (problem.status !== 0 && problem.status < 500) this.toasts.error(problemMessage(problem));
      },
    });
  }

  protected restart(): void {
    this.answers.set({});
    this.index.set(0);
    this.result.set(null);
  }

  /** Review of a question after correction. */
  protected review(questionId: number) {
    return this.result()?.results.find((r) => r.questionId === questionId) ?? null;
  }

  protected choiceLabel(question: QuizQuestion, choiceId: number | undefined): string {
    return question.choices.find((c) => c.id === choiceId)?.label ?? '—';
  }

  protected errorMessage(): string {
    const problem = toProblem(this.quiz.error());
    return problem.status === 404 ? "Ce quiz n'existe pas ou a été supprimé." : problemMessage(problem);
  }
}
