import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="page not-found">
      <div class="bars" aria-hidden="true">
        @for (h of bars; track $index) {
          <span [style.height.%]="h"></span>
        }
      </div>
      <p class="code">404</p>
      <h1>Cette page n'existe pas</h1>
      <p class="muted">Le lien est peut-être incorrect, ou la page a été déplacée.</p>
      <div class="row center">
        <a routerLink="/" class="btn btn-primary">Retour aux tris</a>
        <a routerLink="/dijkstra" class="btn">Essayer Dijkstra</a>
      </div>
    </section>
  `,
  styles: `
    .not-found { text-align: center; padding-top: 72px; }
    .bars {
      display: flex; align-items: flex-end; justify-content: center; gap: 6px;
      height: 90px; margin-bottom: 16px;
      span { width: 14px; border-radius: 4px 4px 0 0; background: var(--viz-bar); }
      span:nth-child(4) { background: var(--viz-swap); }
      span:nth-child(5) { background: var(--viz-compare); }
    }
    .code { font-size: 3.5rem; font-weight: 800; color: var(--primary); margin: 0; line-height: 1; }
    .center { justify-content: center; margin-top: 24px; }
  `,
})
export class NotFoundComponent {
  /** An unsorted array: the page itself is "not found" in order. */
  protected readonly bars = [30, 55, 40, 95, 20, 70, 45, 85];
}
