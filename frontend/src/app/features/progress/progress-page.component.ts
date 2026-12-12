import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ProgressService } from '../../core/api/progress.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { ALGORITHM_LABELS, AlgorithmCode, isSortingCode } from '../../core/models';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { IconComponent } from '../../shared/components/icon.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';
import { computeBadges, suggestNext } from './achievements';

@Component({
  selector: 'app-progress-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, EmptyStateComponent, SkeletonComponent, IconComponent],
  templateUrl: './progress-page.component.html',
  styleUrl: './progress-page.component.scss',
})
export class ProgressPageComponent {
  private readonly progressService = inject(ProgressService);
  protected readonly labels = ALGORITHM_LABELS;

  protected readonly progress = rxResource({ stream: () => this.progressService.mine() });
  protected readonly current = computed(() => (this.progress.hasValue() ? this.progress.value() : null));
  protected readonly badges = computed(() => {
    const p = this.current();
    return p ? computeBadges(p) : [];
  });
  protected readonly earnedCount = computed(() => this.badges().filter((b) => b.earned).length);
  protected readonly suggestion = computed(() => {
    const p = this.current();
    return p ? suggestNext(p) : null;
  });

  /** Where to practise an algorithm. */
  protected practiceLink(code: AlgorithmCode): string {
    return isSortingCode(code) ? '/' : '/dijkstra';
  }

  protected errorMessage(): string {
    return problemMessage(toProblem(this.progress.error()));
  }
}
