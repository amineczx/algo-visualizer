import { TestBed } from '@angular/core/testing';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    service = TestBed.inject(ToastService);
  });

  afterEach(() => vi.useRealTimers());

  it('shows a toast and removes it after its duration', () => {
    service.success('Enregistré');
    expect(service.toasts().map((t) => t.message)).toEqual(['Enregistré']);

    vi.advanceTimersByTime(3500);
    expect(service.toasts()).toEqual([]);
  });

  it('does not stack the same message twice and keeps at most 4 toasts', () => {
    service.error('Réseau indisponible');
    service.error('Réseau indisponible');
    expect(service.toasts().length).toBe(1);

    ['a', 'b', 'c', 'd', 'e'].forEach((m) => service.info(m));
    expect(service.toasts().map((t) => t.message)).toEqual(['b', 'c', 'd', 'e']);
  });

  it('can be dismissed manually', () => {
    service.info('Bonjour');
    service.dismiss(service.toasts()[0].id);
    expect(service.toasts()).toEqual([]);
  });
});
