import { ChangeDetectionStrategy, Component, computed, inject, input, numberAttribute } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ScenarioService } from '../../core/api/scenario.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { isGridData } from '../../core/models';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { IconComponent } from '../../shared/components/icon.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';
import { ScenarioActions } from '../../shared/scenarios/scenario-actions.service';
import { PathfindingPageComponent } from '../pathfinding/pathfinding-page.component';
import { VisualizerPageComponent } from '../visualizer/visualizer-page.component';

/**
 * Shareable link /scenarios/:id: loads the scenario (public ones without an account) and opens it in
 * the matching visualizer.
 */
@Component({
  selector: 'app-scenario-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, VisualizerPageComponent, PathfindingPageComponent, EmptyStateComponent, SkeletonComponent, IconComponent],
  template: `
    @if (scenario.isLoading()) {
      <section class="page"><app-skeleton [lines]="6" /></section>
    } @else if (error(); as e) {
      <section class="page">
        <app-empty-state icon="alert" tone="error" [title]="e.title" [message]="e.message">
          @if (e.signIn) {
            <a class="btn btn-primary" routerLink="/login" [queryParams]="{ returnUrl: '/scenarios/' + id() }">Se connecter</a>
          } @else if (e.retry) {
            <button type="button" class="btn" (click)="scenario.reload()">Réessayer</button>
          }
          <a class="btn" routerLink="/gallery">Voir la galerie</a>
        </app-empty-state>
      </section>
    } @else if (current(); as s) {
      @if (s.isPublic || isOwner()) {
        <div class="share page">
          <span class="muted"><app-icon [name]="s.isPublic ? 'globe' : 'lock'" [size]="14" /> {{ s.isPublic ? 'Scénario public' : 'Scénario privé (visible par vous seul)' }}</span>
          @if (s.isPublic) {
            <button type="button" class="btn btn-sm" (click)="actions.copyLink(s)"><app-icon name="link" [size]="14" /> Copier le lien</button>
          }
        </div>
      }
      @if (isGrid()) {
        <app-pathfinding-page [scenario]="s" />
      } @else {
        <app-visualizer-page [scenario]="s" />
      }
    }
  `,
  styles: `
    .share { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding-bottom: 0; }
    .share .muted { display: inline-flex; align-items: center; gap: 6px; font-size: 0.85rem; }
  `,
})
export class ScenarioPageComponent {
  private readonly scenarios = inject(ScenarioService);
  private readonly auth = inject(AuthService);
  protected readonly actions = inject(ScenarioActions);

  /** Route parameter :id. */
  readonly id = input.required({ transform: numberAttribute });

  protected readonly scenario = rxResource({
    // undefined params: no request (invalid id in the URL)
    params: () => (Number.isNaN(this.id()) ? undefined : { id: this.id() }),
    stream: ({ params }) => this.scenarios.get(params.id),
  });

  /** value() throws while the resource is in error: always read it through hasValue(). */
  protected readonly current = computed(() => (this.scenario.hasValue() ? this.scenario.value() : null));

  protected readonly isGrid = computed(() => {
    const s = this.current();
    return !!s && isGridData(s.inputData);
  });

  protected readonly isOwner = computed(() => this.current()?.ownerUsername === this.auth.user()?.username);

  protected readonly error = computed(() => {
    if (Number.isNaN(this.id())) return { title: 'Scénario introuvable', message: "Ce lien n'est pas valide.", signIn: false, retry: false };
    const raw = this.scenario.error();
    if (!raw) return null;
    const problem = toProblem(raw);
    switch (problem.status) {
      case 404:
        return { title: 'Scénario introuvable', message: "Il a peut-être été supprimé par son auteur.", signIn: false, retry: false };
      case 401:
        return { title: 'Scénario privé', message: 'Connectez-vous pour voir ce scénario privé.', signIn: true, retry: false };
      case 403:
        return { title: 'Scénario privé', message: "Son auteur ne l'a pas rendu public.", signIn: false, retry: false };
      default:
        return { title: 'Chargement impossible', message: problemMessage(problem), signIn: false, retry: true };
    }
  });
}
