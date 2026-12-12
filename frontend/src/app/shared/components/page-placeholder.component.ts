import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { EmptyStateComponent } from './empty-state.component';

/** Temporary page for the routes whose feature is not built yet. */
@Component({
  selector: 'app-page-placeholder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EmptyStateComponent],
  template: `
    <section class="page">
      <header class="page-header"><h1>{{ title }}</h1></header>
      <app-empty-state title="Bientôt disponible" message="Cette page est en cours de construction." icon="sparkles" />
    </section>
  `,
})
export class PagePlaceholderComponent {
  protected readonly title = inject(ActivatedRoute).snapshot.title ?? '';
}
