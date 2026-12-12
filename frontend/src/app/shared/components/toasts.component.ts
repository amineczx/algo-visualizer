import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastKind, ToastService } from '../../core/notifications/toast.service';
import { IconComponent, IconName } from './icon.component';

const ICON: Readonly<Record<ToastKind, IconName>> = { success: 'check', error: 'alert', info: 'info' };

@Component({
  selector: 'app-toasts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <div class="toasts" aria-live="polite" aria-atomic="false">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast" [class]="'toast toast-' + toast.kind" [attr.role]="toast.kind === 'error' ? 'alert' : 'status'">
          <app-icon [name]="icon[toast.kind]" />
          <span class="message">{{ toast.message }}</span>
          <button type="button" class="btn btn-ghost btn-icon btn-sm" (click)="toastService.dismiss(toast.id)" aria-label="Fermer la notification">
            <app-icon name="x" [size]="16" />
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .toasts {
      position: fixed;
      right: 16px;
      bottom: 16px;
      z-index: 1100;
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: min(380px, calc(100vw - 32px));
    }
    .toast {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 8px 10px 14px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-left: 4px solid var(--primary);
      border-radius: var(--radius);
      box-shadow: var(--shadow-lg);
      animation: toast-in 180ms ease-out;
    }
    .toast-success { border-left-color: var(--success); app-icon { color: var(--success); } }
    .toast-error { border-left-color: var(--danger); app-icon { color: var(--danger); } }
    .toast-info app-icon { color: var(--primary); }
    .message { flex: 1; font-weight: 500; font-size: 0.92rem; }
    @keyframes toast-in {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: none; }
    }
  `,
})
export class ToastsComponent {
  protected readonly toastService = inject(ToastService);
  protected readonly icon = ICON;
}
