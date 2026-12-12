import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { ScenarioService } from '../../core/api/scenario.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { Scenario } from '../../core/models';
import { ToastService } from '../../core/notifications/toast.service';
import { ConfirmService } from '../../shared/components/confirm.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { IconComponent } from '../../shared/components/icon.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';
import { ScenarioActions } from '../../shared/scenarios/scenario-actions.service';
import { ScenarioCardComponent } from '../../shared/scenarios/scenario-card.component';

const PAGE_SIZE = 12;

@Component({
  selector: 'app-my-scenarios-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ScenarioCardComponent, PaginationComponent, EmptyStateComponent, SkeletonComponent, IconComponent],
  templateUrl: './my-scenarios-page.component.html',
})
export class MyScenariosPageComponent {
  private readonly scenarios = inject(ScenarioService);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  protected readonly actions = inject(ScenarioActions);

  protected readonly page = signal(0);
  /** Scenario with a request in progress (its buttons are disabled meanwhile). */
  protected readonly busyId = signal<number | null>(null);

  protected readonly list = rxResource({
    params: () => ({ page: this.page(), size: PAGE_SIZE, sort: 'updatedAt,desc' }),
    stream: ({ params }) => this.scenarios.mine(params),
  });

  protected readonly skeletons = Array.from({ length: 6 });

  protected errorMessage(): string {
    return problemMessage(toProblem(this.list.error()));
  }

  protected rename(scenario: Scenario): void {
    this.actions.rename(scenario).subscribe({ next: (updated) => this.replace(updated), error: () => undefined });
  }

  protected toggleVisibility(scenario: Scenario): void {
    this.busyId.set(scenario.id);
    this.scenarios.patch(scenario, { isPublic: !scenario.isPublic }).subscribe({
      next: (updated) => {
        this.busyId.set(null);
        this.replace(updated);
        this.toasts.success(updated.isPublic ? 'Scénario public : il apparaît dans la galerie.' : 'Scénario redevenu privé.');
      },
      error: (error: unknown) => {
        this.busyId.set(null);
        this.toasts.error(problemMessage(toProblem(error)));
      },
    });
  }

  protected remove(scenario: Scenario): void {
    this.confirm
      .confirm({
        title: 'Supprimer ce scénario ?',
        message: `« ${scenario.title} » sera définitivement supprimé. Les exécutions déjà enregistrées sont conservées.`,
        confirmLabel: 'Supprimer',
        danger: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.busyId.set(scenario.id);
          return this.scenarios.delete(scenario.id);
        }),
      )
      .subscribe({
        next: () => {
          this.busyId.set(null);
          this.toasts.success('Scénario supprimé.');
          // last item of a page: go back one page, otherwise reload the current one
          const current = this.list.value();
          if (current && current.content.length === 1 && this.page() > 0) this.page.update((p) => p - 1);
          else this.list.reload();
        },
        error: (error: unknown) => {
          this.busyId.set(null);
          this.toasts.error(problemMessage(toProblem(error)));
        },
      });
  }

  private replace(updated: Scenario): void {
    this.list.update((page) => page && { ...page, content: page.content.map((s) => (s.id === updated.id ? updated : s)) });
  }
}
