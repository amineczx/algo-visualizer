import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

const DURATION_MS: Readonly<Record<ToastKind, number>> = { success: 3500, info: 4000, error: 6000 };
const MAX_TOASTS = 4;

/** Transient notifications, rendered by <app-toasts> (an aria-live region). */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();

  readonly toasts = signal<readonly Toast[]>([]);

  success(message: string): void {
    this.show('success', message);
  }

  error(message: string): void {
    this.show('error', message);
  }

  info(message: string): void {
    this.show('info', message);
  }

  dismiss(id: number): void {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private show(kind: ToastKind, message: string): void {
    // the same message twice in a row (e.g. several failed requests) is shown once
    if (this.toasts().some((t) => t.message === message && t.kind === kind)) {
      return;
    }
    const toast: Toast = { id: this.nextId++, kind, message };
    this.toasts.update((list) => [...list, toast].slice(-MAX_TOASTS));
    this.timers.set(
      toast.id,
      setTimeout(() => this.dismiss(toast.id), DURATION_MS[kind]),
    );
  }
}
