import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent, IconName } from './icon.component';

/** Placeholder for an empty list or a failed load; actions are projected (<ng-content>). */
@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <div class="empty" [class.error]="tone() === 'error'" [attr.role]="tone() === 'error' ? 'alert' : null">
      <div class="icon"><app-icon [name]="icon()" [size]="28" /></div>
      <h2>{{ title() }}</h2>
      @if (message()) {
        <p>{{ message() }}</p>
      }
      <div class="actions"><ng-content /></div>
    </div>
  `,
  styles: `
    .empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      padding: 48px 24px;
      background: var(--surface);
      border: 1px dashed var(--border);
      border-radius: var(--radius-lg);
    }
    .icon {
      display: grid;
      place-items: center;
      width: 56px;
      height: 56px;
      margin-bottom: 12px;
      border-radius: 50%;
      color: var(--primary);
      background: var(--primary-soft);
    }
    .error .icon { color: var(--danger); background: var(--danger-soft); }
    h2 { font-size: 1.1rem; margin-bottom: 4px; }
    p { color: var(--text-muted); max-width: 420px; margin-bottom: 0; }
    .actions:not(:empty) { margin-top: 16px; display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
  `,
})
export class EmptyStateComponent {
  readonly title = input.required<string>();
  readonly message = input<string>();
  readonly icon = input<IconName>('folder');
  readonly tone = input<'neutral' | 'error'>('neutral');
}
