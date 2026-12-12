import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ScenarioInputData, isGridData } from '../../core/models';

/** Thumbnail of a scenario input: mini bars for an array, mini grid for Dijkstra (SVG, no interaction). */
@Component({
  selector: 'app-scenario-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg [attr.viewBox]="'0 0 ' + view().w + ' ' + view().h" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      @for (shape of view().shapes; track $index) {
        <rect [attr.x]="shape.x" [attr.y]="shape.y" [attr.width]="shape.w" [attr.height]="shape.h" [attr.class]="shape.kind" />
      }
    </svg>
  `,
  styles: `
    :host { display: block; height: 72px; padding: 8px; border-radius: var(--radius); background: var(--surface-2); }
    svg { display: block; width: 100%; height: 100%; }
    .bar { fill: var(--viz-bar); }
    .wall { fill: var(--cell-wall); }
    .start { fill: var(--cell-start); }
    .end { fill: var(--cell-end); }
  `,
})
export class ScenarioPreviewComponent {
  readonly data = input.required<ScenarioInputData>();

  protected readonly view = computed(() => {
    const data = this.data();
    if (isGridData(data)) {
      const rows = data.cells.length;
      const cols = data.cells[0]?.length ?? 0;
      const shapes: { x: number; y: number; w: number; h: number; kind: string }[] = [];
      data.cells.forEach((line, r) =>
        [...line].forEach((ch, c) => {
          const kind = ch === '#' ? 'wall' : ch === 'S' ? 'start' : ch === 'E' ? 'end' : null;
          if (kind) shapes.push({ x: c, y: r, w: 1, h: 1, kind });
        }),
      );
      return { w: Math.max(1, cols), h: Math.max(1, rows), shapes };
    }
    const max = Math.max(1, ...data);
    const shapes = data.map((v, i) => {
      const h = Math.max(2, (v / max) * 100);
      return { x: i * 10 + 1, y: 100 - h, w: 8, h, kind: 'bar' };
    });
    return { w: Math.max(10, data.length * 10), h: 100, shapes };
  });
}
