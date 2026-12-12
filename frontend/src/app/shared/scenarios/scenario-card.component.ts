import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ALGORITHM_LABELS, Scenario } from '../../core/models';
import { IconComponent } from '../components/icon.component';
import { ScenarioPreviewComponent } from './scenario-preview.component';

/** Card of a scenario (gallery and "my scenarios"); page-specific actions are projected. */
@Component({
  selector: 'app-scenario-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, IconComponent, ScenarioPreviewComponent],
  template: `
    <article class="card scenario">
      <a [routerLink]="['/scenarios', scenario().id]" class="preview-link" [attr.aria-label]="'Ouvrir ' + scenario().title">
        <app-scenario-preview [data]="scenario().inputData" />
      </a>
      <div class="body">
        <div class="tags">
          <span class="badge">{{ labels[scenario().algorithmCode] }}</span>
          @if (showVisibility()) {
            <span class="badge" [class.badge-success]="scenario().isPublic">
              <app-icon [name]="scenario().isPublic ? 'globe' : 'lock'" [size]="12" />
              {{ scenario().isPublic ? 'Public' : 'Privé' }}
            </span>
          }
        </div>
        <h3><a [routerLink]="['/scenarios', scenario().id]">{{ scenario().title }}</a></h3>
        <p class="meta">
          {{ scenario().inputType === 'GRID' ? scenario().inputSize + ' cases' : scenario().inputSize + ' valeurs' }}
          · par {{ scenario().ownerUsername }} · {{ scenario().updatedAt | date: 'd MMM y' }}
        </p>
      </div>
      <div class="actions"><ng-content /></div>
    </article>
  `,
  styles: `
    .scenario { display: flex; flex-direction: column; gap: 12px; height: 100%; padding: 14px; }
    .preview-link { display: block; border-radius: var(--radius); }
    .preview-link:focus-visible { outline: none; box-shadow: var(--focus-ring); }
    .body { flex: 1; }
    .tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
    h3 { margin: 0 0 4px; font-size: 1rem; line-height: 1.3; }
    h3 a { color: var(--text); text-decoration: none; }
    h3 a:hover { color: var(--primary); }
    .meta { margin: 0; color: var(--text-muted); font-size: 0.82rem; }
    .actions { display: flex; flex-wrap: wrap; gap: 6px; }
    .actions:empty { display: none; }
  `,
})
export class ScenarioCardComponent {
  readonly scenario = input.required<Scenario>();
  readonly showVisibility = input(false);
  protected readonly labels = ALGORITHM_LABELS;
}
