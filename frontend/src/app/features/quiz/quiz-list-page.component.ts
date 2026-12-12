import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { QuizService } from '../../core/api/quiz.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { ALGORITHM_LABELS, AlgorithmCode } from '../../core/models';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { IconComponent } from '../../shared/components/icon.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';

/** Choose a quiz, optionally filtered by algorithm (?algorithm=…). */
@Component({
  selector: 'app-quiz-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, EmptyStateComponent, SkeletonComponent, IconComponent],
  templateUrl: './quiz-list-page.component.html',
  styleUrl: './quiz.scss',
})
export class QuizListPageComponent {
  private readonly quizzes = inject(QuizService);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  readonly algorithm = input<string>();

  protected readonly labels = ALGORITHM_LABELS;
  protected readonly codes = Object.keys(ALGORITHM_LABELS) as AlgorithmCode[];
  protected readonly filter = computed(() => {
    const value = this.algorithm();
    return value && value in ALGORITHM_LABELS ? (value as AlgorithmCode) : '';
  });

  protected readonly list = rxResource({
    params: () => ({ algorithm: this.filter() || null }),
    stream: ({ params }) => this.quizzes.list(params.algorithm),
  });

  protected readonly skeletons = Array.from({ length: 6 });

  protected setFilter(code: string): void {
    void this.router.navigate([], { queryParams: { algorithm: code || null }, replaceUrl: true });
  }

  protected errorMessage(): string {
    return problemMessage(toProblem(this.list.error()));
  }
}
