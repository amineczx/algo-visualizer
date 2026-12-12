import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LoadStatus } from '../../core/api/algorithm.service';
import { Algorithm } from '../../core/models';
import { SkeletonComponent } from './skeleton.component';

/** Complexities, stability and description of an algorithm, as returned by GET /api/algorithms. */
@Component({
  selector: 'app-algorithm-info',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SkeletonComponent],
  template: `
    <section class="card info" [attr.aria-busy]="status() === 'loading'">
      @if (algorithm(); as algo) {
        <header class="card-title">
          <h2>{{ algo.name }}</h2>
          @if (algo.stable !== undefined) {
            <span class="badge" [class.badge-success]="algo.stable" [class.badge-warning]="!algo.stable">
              {{ algo.stable ? 'Stable' : 'Non stable' }}
            </span>
          }
        </header>
        <dl class="complexities">
          <div><dt>Meilleur cas</dt><dd>{{ algo.timeComplexity.best }}</dd></div>
          <div><dt>Cas moyen</dt><dd>{{ algo.timeComplexity.average }}</dd></div>
          <div><dt>Pire cas</dt><dd>{{ algo.timeComplexity.worst }}</dd></div>
          <div><dt>Mémoire</dt><dd>{{ algo.spaceComplexity }}</dd></div>
        </dl>
        <p class="description">{{ algo.description }}</p>
      } @else if (status() === 'error') {
        <h2 class="card-title">Informations indisponibles</h2>
        <p class="muted">Le catalogue n'a pas pu être chargé. La visualisation fonctionne quand même.</p>
        <button type="button" class="btn btn-sm" (click)="retry.emit()">Réessayer</button>
      } @else {
        <app-skeleton [lines]="1" height="22px" />
        <div class="spacer"></div>
        <app-skeleton [lines]="5" />
      }
    </section>
  `,
  styles: `
    .info h2 { margin: 0; font-size: 1.1rem; }
    .complexities {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin: 0 0 14px;
      div { padding: 8px 10px; border-radius: var(--radius); background: var(--surface-2); }
      dt { font-size: 0.75rem; color: var(--text-muted); font-weight: 600; }
      dd { margin: 0; font-family: var(--font-mono); font-weight: 600; }
    }
    .description { margin: 0; color: var(--text-muted); font-size: 0.92rem; }
    .spacer { height: 14px; }
  `,
})
export class AlgorithmInfoComponent {
  readonly algorithm = input<Algorithm | undefined>();
  readonly status = input<LoadStatus>('loading');
  readonly retry = output();
}
