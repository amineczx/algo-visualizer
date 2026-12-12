import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ProgressService } from '../../core/api/progress.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { LeaderboardPeriod } from '../../core/models';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { IconComponent } from '../../shared/components/icon.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';

/** Top 20 by sum of best quiz scores; the signed-in user is highlighted. */
@Component({
  selector: 'app-leaderboard-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, EmptyStateComponent, SkeletonComponent, IconComponent],
  templateUrl: './leaderboard-page.component.html',
  styleUrl: './leaderboard-page.component.scss',
})
export class LeaderboardPageComponent {
  private readonly progressService = inject(ProgressService);
  protected readonly auth = inject(AuthService);

  protected readonly tabs: { period: LeaderboardPeriod; label: string }[] = [
    { period: 'WEEK', label: 'Semaine' },
    { period: 'MONTH', label: 'Mois' },
    { period: 'ALL', label: 'Tout' },
  ];
  protected readonly period = signal<LeaderboardPeriod>('WEEK');

  protected readonly board = rxResource({
    params: () => ({ period: this.period() }),
    stream: ({ params }) => this.progressService.leaderboard(params.period),
  });
  protected readonly current = computed(() => (this.board.hasValue() ? this.board.value() : null));
  protected readonly me = computed(() => this.auth.user()?.username ?? null);
  protected readonly myEntry = computed(() => this.current()?.entries.find((e) => e.username === this.me()) ?? null);

  /** Tabs follow the WAI-ARIA pattern: arrows move between tabs. */
  protected onTabKey(event: KeyboardEvent, index: number): void {
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (index + delta + this.tabs.length) % this.tabs.length;
    this.period.set(this.tabs[next].period);
    const list = (event.currentTarget as HTMLElement).parentElement;
    (list?.children[next] as HTMLElement | undefined)?.focus();
  }

  protected errorMessage(): string {
    return problemMessage(toProblem(this.board.error()));
  }
}
