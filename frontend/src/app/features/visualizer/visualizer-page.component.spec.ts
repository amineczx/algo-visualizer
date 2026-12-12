import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { VisualizerPageComponent } from './visualizer-page.component';

describe('VisualizerPageComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [VisualizerPageComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => vi.unstubAllGlobals());

  function create() {
    const fixture = TestBed.createComponent(VisualizerPageComponent);
    fixture.detectChanges();
    http.expectOne('/api/algorithms').flush([]);
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('loads the catalogue and renders the bars and controls', () => {
    const { el } = create();
    expect(el.querySelectorAll('app-sort-bars .bar').length).toBe(40);
    expect(el.querySelector('.play')?.textContent).toContain('Lecture');
  });

  it('with reduced motion, Play shows the result at once and records the run', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }) as MediaQueryList);
    const { fixture, el } = create();

    (el.querySelector('.play') as HTMLButtonElement).click();
    fixture.detectChanges();

    const request = http.expectOne('/api/runs');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toMatchObject({ algorithmCode: 'BUBBLE_SORT', inputSize: 40, durationMs: 0 });
    expect(request.request.body.comparisons).toBeGreaterThan(0);
    request.flush({});
    fixture.detectChanges();
    await fixture.whenStable();

    expect(el.querySelector('.result')?.textContent).toContain('Trié en');
    expect(el.querySelector('.lane-header .badge')?.textContent).toContain('Exécution enregistrée');
    expect(el.querySelectorAll('app-sort-bars .bar.sorted').length).toBe(40);
  });

  it('steps forwards and backwards with the buttons and the keyboard', () => {
    const { fixture, el } = create();
    const steps = () => el.querySelectorAll('.metrics dd')[3].textContent?.trim().split(' / ')[0];

    (el.querySelector('[aria-label="Étape suivante"]') as HTMLButtonElement).click();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    expect(steps()).toBe('2');

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    fixture.detectChanges();
    expect(steps()).toBe('1');

    (el.querySelector('[aria-label="Réinitialiser"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(steps()).toBe('0');
  });

  it('runs two algorithms side by side in comparison mode', async () => {
    const { fixture, el } = create();
    const compare = [...el.querySelectorAll<HTMLButtonElement>('.segmented button')][1];
    compare.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(el.querySelectorAll('app-sort-bars').length).toBe(2);
    const selects = [...el.querySelectorAll<HTMLSelectElement>('.algo-select')];
    expect(selects.map((s) => s.value)).toEqual(['BUBBLE_SORT', 'QUICK_SORT']);
  });
});
