import { TestBed } from '@angular/core/testing';
import { BarChartComponent, niceMax } from './bar-chart.component';

describe('BarChartComponent', () => {
  it('rounds the axis maximum to a readable value', () => {
    expect(niceMax(0)).toBe(1);
    expect(niceMax(19_900)).toBe(20_000);
    expect(niceMax(4950)).toBe(5000);
    expect(niceMax(130)).toBe(200);
    expect(niceMax(2.2)).toBe(2.5);
  });

  it('draws one bar per value present, with an accessible label and a legend for several series', () => {
    const fixture = TestBed.createComponent(BarChartComponent);
    fixture.componentRef.setInput('label', 'Comparaisons');
    fixture.componentRef.setInput('unit', 'comparaisons');
    fixture.componentRef.setInput('categories', ['1-25', '26-50']);
    fixture.componentRef.setInput('series', [
      { key: 'A', label: 'Tri à bulles', color: 'red', values: [45, 748] },
      { key: 'B', label: 'Tri rapide', color: 'blue', values: [null, 300] },
    ]);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const bars = el.querySelectorAll('path.bar');
    expect(bars.length).toBe(3);
    expect(bars[0].getAttribute('aria-label')).toBe('Tri à bulles, 1-25 : 45 comparaisons');
    expect(el.querySelectorAll('.legend li').length).toBe(2);

    bars[1].dispatchEvent(new Event('mouseenter'));
    fixture.detectChanges();
    expect(el.querySelector('.tooltip')?.textContent).toContain('748');
  });

  it('has no legend for a single series', () => {
    const fixture = TestBed.createComponent(BarChartComponent);
    fixture.componentRef.setInput('label', 'x');
    fixture.componentRef.setInput('categories', ['a']);
    fixture.componentRef.setInput('series', [{ key: 'A', label: 'Dijkstra', color: 'red', values: [3] }]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.legend')).toBeNull();
  });
});
