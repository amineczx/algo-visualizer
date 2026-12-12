import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ScenarioService } from '../../core/api/scenario.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { ALGORITHM_LABELS, AlgorithmCode } from '../../core/models';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';
import { ScenarioCardComponent } from '../../shared/scenarios/scenario-card.component';

const PAGE_SIZE = 12;

/** Public scenarios, filterable by algorithm (?algorithm=… keeps the filter in the URL). */
@Component({
  selector: 'app-gallery-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ScenarioCardComponent, PaginationComponent, EmptyStateComponent, SkeletonComponent],
  template: `
    <section class="page">
      <header class="page-header">
        <div>
          <h1>Galerie publique</h1>
          <p>Les scénarios partagés par la communauté : ouvrez-en un pour le rejouer dans le visualiseur.</p>
        </div>
        <div class="field filter">
          <label for="gallery-algorithm">Algorithme</label>
          <select id="gallery-algorithm" class="select" [ngModel]="filter()" (ngModelChange)="setFilter($event)">
            <option value="">Tous les algorithmes</option>
            @for (code of codes; track code) {
              <option [value]="code">{{ labels[code] }}</option>
            }
          </select>
        </div>
      </header>

      @if (list.isLoading() && !list.hasValue()) {
        <div class="grid-cards">
          @for (s of skeletons; track $index) {
            <div class="card"><app-skeleton [lines]="1" height="72px" /><app-skeleton [lines]="2" /></div>
          }
        </div>
      } @else if (list.error()) {
        <div class="card">
          <app-empty-state icon="alert" tone="error" title="Impossible de charger la galerie" [message]="errorMessage()">
            <button type="button" class="btn" (click)="list.reload()">Réessayer</button>
          </app-empty-state>
        </div>
      } @else if (list.value(); as result) {
        @if (result.content.length === 0) {
          <div class="card">
            <app-empty-state icon="globe" title="Aucun scénario public" [message]="filter() ? 'Aucun scénario public pour cet algorithme pour le moment.' : 'Soyez le premier à partager un scénario !'">
              @if (filter()) {
                <button type="button" class="btn" (click)="setFilter('')">Voir tous les algorithmes</button>
              }
            </app-empty-state>
          </div>
        } @else {
          <div class="grid-cards" [attr.aria-busy]="list.isLoading()">
            @for (scenario of result.content; track scenario.id) {
              <app-scenario-card [scenario]="scenario" />
            }
          </div>
          <app-pagination [page]="result.page" [totalPages]="result.totalPages" (pageChange)="page.set($event)" />
        }
      }
    </section>
  `,
  styles: `.filter { min-width: 220px; margin: 0; }`,
})
export class GalleryPageComponent {
  private readonly scenarios = inject(ScenarioService);
  private readonly router = inject(Router);

  /** Query parameter ?algorithm=. */
  readonly algorithm = input<string>();

  protected readonly labels = ALGORITHM_LABELS;
  protected readonly codes = Object.keys(ALGORITHM_LABELS) as AlgorithmCode[];
  protected readonly filter = computed(() => {
    const value = this.algorithm();
    return value && value in ALGORITHM_LABELS ? (value as AlgorithmCode) : '';
  });
  protected readonly page = signal(0);
  protected readonly skeletons = Array.from({ length: 6 });

  protected readonly list = rxResource({
    params: () => ({ algorithm: this.filter() || null, page: this.page(), size: PAGE_SIZE }),
    stream: ({ params }) => this.scenarios.gallery(params.algorithm, { page: params.page, size: params.size }),
  });

  protected setFilter(code: string): void {
    this.page.set(0);
    void this.router.navigate([], { queryParams: { algorithm: code || null }, replaceUrl: true });
  }

  protected errorMessage(): string {
    return problemMessage(toProblem(this.list.error()));
  }
}
