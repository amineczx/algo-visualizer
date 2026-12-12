import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from './icon.component';

/** Zero-based pagination, matching the Spring `page` parameter. */
@Component({
  selector: 'app-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    @if (totalPages() > 1) {
      <nav class="pagination" aria-label="Pagination">
        <button type="button" class="btn btn-sm" [disabled]="page() === 0" (click)="pageChange.emit(page() - 1)" aria-label="Page précédente">
          <app-icon name="chevronLeft" [size]="16" />
        </button>
        @for (p of pages(); track $index) {
          @if (p === null) {
            <span class="gap" aria-hidden="true">…</span>
          } @else {
            <button
              type="button"
              class="btn btn-sm"
              [class.btn-primary]="p === page()"
              [attr.aria-current]="p === page() ? 'page' : null"
              [attr.aria-label]="'Page ' + (p + 1)"
              (click)="pageChange.emit(p)"
            >
              {{ p + 1 }}
            </button>
          }
        }
        <button type="button" class="btn btn-sm" [disabled]="page() >= totalPages() - 1" (click)="pageChange.emit(page() + 1)" aria-label="Page suivante">
          <app-icon name="chevronRight" [size]="16" />
        </button>
      </nav>
    }
  `,
  styles: `
    .pagination { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 20px; }
    .btn { min-width: 34px; padding: 0 10px; }
    .gap { align-self: center; color: var(--text-muted); padding: 0 4px; }
  `,
})
export class PaginationComponent {
  readonly page = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly pageChange = output<number>();

  /** First, last, and the pages around the current one; null marks a gap. */
  protected readonly pages = computed<(number | null)[]>(() => {
    const total = this.totalPages();
    const current = this.page();
    const result: (number | null)[] = [];
    for (let p = 0; p < total; p++) {
      if (p === 0 || p === total - 1 || Math.abs(p - current) <= 1) {
        result.push(p);
      } else if (result[result.length - 1] !== null) {
        result.push(null);
      }
    }
    return result;
  });
}
