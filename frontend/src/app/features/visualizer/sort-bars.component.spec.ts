import { TestBed } from '@angular/core/testing';
import { SortFrame } from '../../algorithms';
import { SortBarsComponent } from './sort-bars.component';

function render(frame: SortFrame): HTMLElement {
  const fixture = TestBed.createComponent(SortBarsComponent);
  fixture.componentRef.setInput('frame', frame);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

const base: SortFrame = {
  array: [10, 40, 20, 30],
  sorted: [false, false, false, true],
  highlight: { type: 'swap', indices: [1, 2] },
  metrics: { comparisons: 3, swaps: 1 },
  position: 4,
  length: 9,
  done: false,
};

describe('SortBarsComponent', () => {
  it('colours compared, swapped and sorted bars and scales heights to the maximum', () => {
    const bars = [...render(base).querySelectorAll<HTMLElement>('.bar')];
    expect(bars.map((b) => b.className.replace('bar ', ''))).toEqual(['idle', 'swap', 'swap', 'sorted']);
    expect(bars[1].style.height).toBe('100%');
    expect(bars[0].style.height).toBe('25%');
  });

  it('shows the values on small arrays only', () => {
    expect(render(base).querySelectorAll('.value').length).toBe(4);
    const big = { ...base, array: Array.from({ length: 30 }, (_, i) => i + 1), sorted: [], highlight: null };
    expect(render(big).querySelectorAll('.value').length).toBe(0);
  });

  it('highlights the pivot of quick sort', () => {
    const el = render({ ...base, sorted: [false, false, false, false], highlight: { type: 'compare', indices: [0, 1], pivot: 3 } });
    expect(el.querySelectorAll('.bar')[3].className).toContain('pivot');
  });
});
