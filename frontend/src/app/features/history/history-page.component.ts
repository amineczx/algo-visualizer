import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RunService } from '../../core/api/run.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { ALGORITHM_LABELS, Run } from '../../core/models';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';

const PAGE_SIZE = 15;

/** GET /api/runs/me: the runs of the signed-in user, newest first by default. */
@Component({
  selector: 'app-history-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink, PaginationComponent, EmptyStateComponent, SkeletonComponent],
  templateUrl: './history-page.component.html',
  styles: `
    .sort { min-width: 200px; margin: 0; }
    .table-wrap { overflow-x: auto; padding: 0; }
    td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
    .algo { font-weight: 600; }
    .total { margin: 0 0 12px; }
  `,
})
export class HistoryPageComponent {
  private readonly runs = inject(RunService);

  protected readonly labels = ALGORITHM_LABELS;
  protected readonly page = signal(0);
  protected readonly sort = signal('createdAt,desc');
  protected readonly sorts = [
    { value: 'createdAt,desc', label: 'Plus récentes' },
    { value: 'createdAt,asc', label: 'Plus anciennes' },
    { value: 'durationMs,desc', label: 'Plus longues' },
    { value: 'inputSize,desc', label: 'Plus grandes entrées' },
  ];

  protected readonly history = rxResource({
    params: () => ({ page: this.page(), size: PAGE_SIZE, sort: this.sort() }),
    stream: ({ params }) => this.runs.history(params),
  });

  protected setSort(value: string): void {
    this.page.set(0);
    this.sort.set(value);
  }

  protected errorMessage(): string {
    return problemMessage(toProblem(this.history.error()));
  }

  /** Sorting runs show swaps, Dijkstra runs the visited cells. */
  protected work(run: Run): string {
    if (run.algorithmCode === 'DIJKSTRA') {
      return `${run.visitedNodes ?? 0} visitées` + (run.pathLength !== undefined ? ` · chemin ${run.pathLength}` : ' · sans chemin');
    }
    return `${run.swaps ?? 0} ${run.algorithmCode === 'MERGE_SORT' ? 'écritures' : 'échanges'}`;
  }

  protected seconds(ms: number): string {
    return (ms / 1000).toFixed(ms < 10_000 ? 2 : 1).replace('.', ',') + ' s';
  }
}
