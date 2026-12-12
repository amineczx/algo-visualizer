import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Loading placeholder: `lines` shimmering bars, or a block of the given height. */
@Component({
  selector: 'app-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-busy': 'true', role: 'status' },
  template: `
    <span class="visually-hidden">Chargement…</span>
    @for (line of rows(); track $index) {
      <div class="bar" [style.height]="height()" [style.width]="line"></div>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 10px; }
    .bar {
      border-radius: var(--radius-sm);
      background: linear-gradient(90deg, var(--surface-2) 25%, var(--surface-3) 50%, var(--surface-2) 75%);
      background-size: 200% 100%;
      animation: shimmer 1.3s infinite linear;
    }
    @keyframes shimmer {
      from { background-position: 200% 0; }
      to { background-position: -200% 0; }
    }
  `,
})
export class SkeletonComponent {
  readonly lines = input(3);
  readonly height = input('16px');

  protected readonly rows = computed(() =>
    Array.from({ length: this.lines() }, (_, i) => (i === this.lines() - 1 && this.lines() > 1 ? '60%' : '100%')),
  );
}
