import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, signal } from '@angular/core';

export interface ChartSeries {
  key: string;
  label: string;
  /** CSS colour, e.g. var(--series-1); follows the entity, never its rank. */
  color: string;
  /** One value per category; null when there is no data for it. */
  values: (number | null)[];
}

interface Bar {
  series: ChartSeries;
  value: number;
  x: number;
  y: number;
  w: number;
  h: number;
  category: string;
}

/** Drawn at the real pixel size of the container (ResizeObserver), so text never scales. */
const H = 280;
const PAD = { top: 16, right: 12, bottom: 34, left: 56 };
const GAP = 2;

/**
 * Grouped bar chart in plain SVG: one group per category, one bar per series, a single y axis
 * starting at zero, recessive grid, hover/focus tooltip and a legend when there are 2+ series.
 * Pair it with a table view (see stats page): colours alone never carry the information.
 */
@Component({
  selector: 'app-bar-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe],
  templateUrl: './bar-chart.component.html',
  styleUrl: './bar-chart.component.scss',
})
export class BarChartComponent {
  readonly categories = input.required<string[]>();
  readonly series = input.required<ChartSeries[]>();
  readonly unit = input('');
  readonly label = input.required<string>();

  protected readonly width = signal(640);
  protected readonly height = H;
  protected readonly pad = PAD;
  protected readonly hovered = signal<Bar | null>(null);

  constructor() {
    const host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => {
        const w = Math.round(entry.contentRect.width);
        if (w > 0) this.width.set(Math.max(280, w));
      });
      observer.observe(host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  private readonly max = computed(() => {
    const values = this.series().flatMap((s) => s.values.filter((v): v is number => v !== null));
    return niceMax(Math.max(0, ...values));
  });

  protected readonly ticks = computed(() => {
    const max = this.max();
    const plotH = H - PAD.top - PAD.bottom;
    return [0, 0.25, 0.5, 0.75, 1].map((f) => ({ value: max * f, y: PAD.top + plotH * (1 - f) }));
  });

  protected readonly groups = computed(() => {
    const cats = this.categories();
    const series = this.series();
    const W = this.width();
    const plotW = W - PAD.left - PAD.right;
    const plotH = H - PAD.top - PAD.bottom;
    const groupW = plotW / Math.max(1, cats.length);
    const inner = groupW * 0.7;
    const barW = Math.max(3, Math.min(40, (inner - GAP * (series.length - 1)) / Math.max(1, series.length)));
    const used = barW * series.length + GAP * (series.length - 1);
    const max = this.max() || 1;
    return cats.map((category, ci) => {
      const x0 = PAD.left + groupW * ci + (groupW - used) / 2;
      const bars: Bar[] = [];
      series.forEach((s, si) => {
        const value = s.values[ci];
        if (value === null || value === undefined) return;
        const h = Math.max(1, (value / max) * plotH);
        bars.push({ series: s, value, category, x: x0 + si * (barW + GAP), y: PAD.top + plotH - h, w: barW, h });
      });
      return { category, cx: PAD.left + groupW * (ci + 0.5), bars };
    });
  });

  /** Rounded top only (4px), flat on the baseline. */
  protected path(bar: Bar): string {
    const r = Math.min(4, bar.w / 2, bar.h);
    const { x, y, w, h } = bar;
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
  }

  protected tooltipLeft(bar: Bar): number {
    return ((bar.x + bar.w / 2) / this.width()) * 100;
  }

  protected tooltipTop(bar: Bar): number {
    return (bar.y / H) * 100;
  }

  protected short(value: number): string {
    if (value >= 1_000_000) return (value / 1_000_000).toFixed(1).replace('.0', '') + ' M';
    if (value >= 1000) return (value / 1000).toFixed(1).replace('.0', '') + ' k';
    return String(Math.round(value * 10) / 10);
  }
}

/** Upper bound rounded to 1, 2, 2.5 or 5 x 10^n so the ticks are round numbers. */
export function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(value)));
  const f = value / exp;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * exp;
}
