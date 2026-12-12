import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ScenarioPageComponent } from './scenario-page.component';

describe('ScenarioPageComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ScenarioPageComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function open(id: string) {
    const fixture = TestBed.createComponent(ScenarioPageComponent);
    fixture.componentRef.setInput('id', id);
    fixture.detectChanges();
    TestBed.tick(); // runs the resource loader (the request stays pending until flushed)
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('opens an array scenario in the sorting visualizer', async () => {
    const { fixture, el } = await open('1');
    http.expectOne('/api/scenarios/1').flush({
      id: 1, title: 'Reversed', algorithmCode: 'INSERTION_SORT', inputType: 'ARRAY', inputData: [5, 4, 3, 2, 1],
      inputSize: 5, isPublic: true, ownerUsername: 'demo', createdAt: '', updatedAt: '',
    });
    await fixture.whenStable();
    fixture.detectChanges();
    TestBed.tick();
    http.match('/api/algorithms').forEach((r) => r.flush([]));
    fixture.detectChanges();
    expect(el.querySelector('h1')?.textContent).toContain('Reversed');
    expect(el.querySelectorAll('app-sort-bars .bar').length).toBe(5);
    expect((el.querySelector('#algo-0') as HTMLSelectElement).value).toBe('INSERTION_SORT');
  });

  it('asks visitors to sign in for a private scenario', async () => {
    const { fixture, el } = await open('9');
    http.expectOne('/api/scenarios/9').flush({ status: 401, detail: 'Sign in to view this private scenario' }, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.textContent).toContain('Scénario privé');
    expect(el.querySelector('a.btn-primary')?.textContent).toContain('Se connecter');
  });

  it('reports a missing scenario without calling the API for an invalid id', async () => {
    const { fixture, el } = await open('abc');
    http.expectNone((r) => r.url.startsWith('/api/scenarios'));
    fixture.detectChanges();
    expect(el.textContent).toContain('Scénario introuvable');
  });
});
