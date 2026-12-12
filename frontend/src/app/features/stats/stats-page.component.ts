import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { StatsService } from '../../core/api/stats.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { ALGORITHM_LABELS, AlgorithmStats, SORTING_CODES, SizeRangeStats, SortingAlgorithmCode } from '../../core/models';
import { BarChartComponent, ChartSeries } from '../../shared/charts/bar-chart.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { IconComponent } from '../../shared/components/icon.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';

type SortMetric = 'avgComparisons' | 'avgSwaps' | 'avgDurationMs';
type PathMetric = 'avgVisitedNodes' | 'avgPathLength' | 'avgDurationMs';

/** Colour follows the algorithm (fixed slot), whatever the filter or the data. */
const SERIES_COLOR: Record<SortingAlgorithmCode, string> = {
  BUBBLE_SORT: 'var(--series-1)',
  SELECTION_SORT: 'var(--series-2)',
  INSERTION_SORT: 'var(--series-3)',
  MERGE_SORT: 'var(--series-4)',
  QUICK_SORT: 'var(--series-5)',
};

/** Public statistics (GET /api/stats/algorithms): averages per algorithm and input size range. */
@Component({
  selector: 'app-stats-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, BarChartComponent, EmptyStateComponent, SkeletonComponent, IconComponent],
  templateUrl: './stats-page.component.html',
  styleUrl: './stats-page.component.scss',
})
export class StatsPageComponent {
  private readonly statsService = inject(StatsService);

  protected readonly labels = ALGORITHM_LABELS;
  protected readonly stats = rxResource({ stream: () => this.statsService.algorithms() });
  /** value() throws while the resource is in error: read it through hasValue(). */
  private readonly all = computed(() => (this.stats.hasValue() ? this.stats.value() : []));

  protected readonly sortMetric = signal<SortMetric>('avgComparisons');
  protected readonly pathMetric = signal<PathMetric>('avgVisitedNodes');
  protected readonly view = signal<'chart' | 'table'>('chart');

  protected readonly sortMetrics: { key: SortMetric; label: string; unit: string }[] = [
    { key: 'avgComparisons', label: 'Comparaisons', unit: 'comparaisons' },
    { key: 'avgSwaps', label: 'Échanges / écritures', unit: 'échanges' },
    { key: 'avgDurationMs', label: 'Durée', unit: 'ms' },
  ];
  protected readonly pathMetrics: { key: PathMetric; label: string; unit: string }[] = [
    { key: 'avgVisitedNodes', label: 'Cases visitées', unit: 'cases' },
    { key: 'avgPathLength', label: 'Longueur du chemin', unit: 'déplacements' },
    { key: 'avgDurationMs', label: 'Durée', unit: 'ms' },
  ];

  protected readonly totalRuns = computed(() => this.all().reduce((sum, s) => sum + s.totalRuns, 0));

  protected readonly sorting = computed(() => this.all().filter((s) => s.algorithmCode !== 'DIJKSTRA'));
  protected readonly dijkstra = computed(() => this.all().find((s) => s.algorithmCode === 'DIJKSTRA') ?? null);

  /** Size ranges in their natural order (by lower bound), taken from the data. */
  protected readonly sortRanges = computed(() => rangesOf(this.sorting()));
  protected readonly pathRanges = computed(() => {
    const d = this.dijkstra();
    return rangesOf(d ? [d] : []);
  });

  protected readonly sortSeries = computed<ChartSeries[]>(() => {
    const metric = this.sortMetric();
    const ranges = this.sortRanges();
    return SORTING_CODES.map((code) => {
      const stats = this.sorting().find((s) => s.algorithmCode === code);
      return {
        key: code,
        label: ALGORITHM_LABELS[code],
        color: SERIES_COLOR[code],
        values: ranges.map((r) => valueOf(stats, r.range, metric)),
      };
    }).filter((s) => s.values.some((v) => v !== null));
  });

  protected readonly pathSeries = computed<ChartSeries[]>(() => {
    const d = this.dijkstra();
    const metric = this.pathMetric();
    return d ? [{ key: 'DIJKSTRA', label: 'Dijkstra', color: 'var(--series-1)', values: this.pathRanges().map((r) => valueOf(d, r.range, metric)) }] : [];
  });

  protected unitOf(list: { key: string; unit: string }[], key: string): string {
    return list.find((m) => m.key === key)?.unit ?? '';
  }

  protected labelOf(list: { key: string; label: string }[], key: string): string {
    return list.find((m) => m.key === key)?.label ?? '';
  }

  protected errorMessage(): string {
    return problemMessage(toProblem(this.stats.error()));
  }
}

function rangesOf(stats: AlgorithmStats[]): { range: string; min: number }[] {
  const seen = new Map<string, number>();
  stats.forEach((s) => s.sizeRanges.forEach((r) => seen.set(r.range, r.minSize)));
  return [...seen.entries()].map(([range, min]) => ({ range, min })).sort((a, b) => a.min - b.min);
}

function valueOf(stats: AlgorithmStats | undefined, range: string, metric: keyof SizeRangeStats): number | null {
  const value = stats?.sizeRanges.find((r) => r.range === range)?.[metric];
  return typeof value === 'number' ? value : null;
}
