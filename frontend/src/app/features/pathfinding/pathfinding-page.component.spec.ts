import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PathfindingPageComponent } from './pathfinding-page.component';

describe('PathfindingPageComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }) as MediaQueryList);
    TestBed.configureTestingModule({
      imports: [PathfindingPageComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => vi.unstubAllGlobals());

  function create() {
    const fixture = TestBed.createComponent(PathfindingPageComponent);
    fixture.detectChanges();
    http.expectOne('/api/algorithms').flush([]);
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('finds the path and records the run', () => {
    const { fixture, el } = create();
    (el.querySelector('.play') as HTMLButtonElement).click();
    fixture.detectChanges();

    const request = http.expectOne('/api/runs');
    expect(request.request.body).toMatchObject({ algorithmCode: 'DIJKSTRA', inputSize: 21 * 41 });
    expect(request.request.body.pathLength).toBeGreaterThan(0);
    request.flush({});
    fixture.detectChanges();

    expect(el.querySelector('.result')?.textContent).toContain('Plus court chemin');
    expect(el.querySelectorAll('.cell.path').length).toBeGreaterThan(0);
  });

  it('builds a maze in which a path exists', () => {
    const { fixture, el } = create();
    const maze = [...el.querySelectorAll<HTMLButtonElement>('.page-header button')].find((b) => b.textContent?.includes('Labyrinthe'));
    maze?.click();
    fixture.detectChanges();
    expect(el.querySelectorAll('.cell.wall').length).toBeGreaterThan(100);

    (el.querySelector('.play') as HTMLButtonElement).click();
    fixture.detectChanges();
    http.expectOne('/api/runs').flush({});
    expect(el.querySelector('.result')?.textContent).toContain('Plus court chemin');
  });
});
