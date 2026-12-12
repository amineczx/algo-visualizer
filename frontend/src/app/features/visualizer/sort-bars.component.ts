import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SortFrame } from '../../algorithms';

type BarState = 'idle' | 'compare' | 'swap' | 'overwrite' | 'sorted' | 'pivot';

/** Bars of the array; colours come from the CSS variables of the theme (--viz-*). */
@Component({
  selector: 'app-sort-bars',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bars" [class.dense]="bars().length > 80" role="img" [attr.aria-label]="label()">
      @for (bar of bars(); track $index) {
        <span class="bar" [class]="'bar ' + bar.state" [style.height.%]="bar.height">
          @if (showValues()) {
            <span class="value">{{ bar.value }}</span>
          }
        </span>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .bars {
      display: flex;
      align-items: flex-end;
      gap: 2px;
      height: var(--bars-height, 320px);
      padding-top: 20px;
    }
    .bars.dense { gap: 1px; }
    .bar {
      position: relative;
      flex: 1 1 0;
      min-width: 1px;
      border-radius: 3px 3px 0 0;
      background: var(--viz-bar);
      transition: background-color 120ms ease;
    }
    .dense .bar { border-radius: 1px 1px 0 0; }
    .compare { background: var(--viz-compare); }
    .swap { background: var(--viz-swap); }
    .overwrite { background: var(--viz-overwrite); }
    .pivot { background: var(--viz-pivot); }
    .sorted { background: var(--viz-sorted); }
    .value {
      position: absolute;
      bottom: 100%;
      left: 50%;
      transform: translateX(-50%);
      padding-bottom: 2px;
      font-size: 0.68rem;
      font-weight: 600;
      color: var(--text-muted);
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class SortBarsComponent {
  readonly frame = input.required<SortFrame>();

  protected readonly showValues = computed(() => this.frame().array.length <= 25);

  protected readonly bars = computed(() => {
    const { array, sorted, highlight } = this.frame();
    const max = Math.max(1, ...array);
    const active = new Set(highlight?.indices ?? []);
    return array.map((value, i) => {
      let state: BarState = sorted[i] ? 'sorted' : 'idle';
      if (highlight && active.has(i)) state = highlight.type as BarState;
      else if (highlight?.pivot === i && !sorted[i]) state = 'pivot';
      return { value, state, height: Math.max(2, (value / max) * 100) };
    });
  });

  protected readonly label = computed(() => {
    const { array, done } = this.frame();
    return `Tableau de ${array.length} valeurs${done ? ', trié' : ''}`;
  });
}
