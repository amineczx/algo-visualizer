import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { filter, switchMap } from 'rxjs';
import { AdminService } from '../../core/api/admin.service';
import { AuthService } from '../../core/auth/auth.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { AdminUser } from '../../core/models';
import { ToastService } from '../../core/notifications/toast.service';
import { ConfirmService } from '../../shared/components/confirm.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { IconComponent } from '../../shared/components/icon.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';

@Component({
  selector: 'app-admin-users',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, EmptyStateComponent, PaginationComponent, SkeletonComponent, IconComponent],
  template: `
    <div class="toolbar"><h2 class="card-title">Utilisateurs</h2></div>
    @if (list.isLoading() && !list.hasValue()) {
      <div class="card"><app-skeleton [lines]="8" height="22px" /></div>
    } @else if (list.error()) {
      <div class="card">
        <app-empty-state icon="alert" tone="error" title="Impossible de charger les utilisateurs" [message]="errorMessage()">
          <button type="button" class="btn" (click)="list.reload()">Réessayer</button>
        </app-empty-state>
      </div>
    } @else if (list.value(); as result) {
      <div class="card table-wrap" [attr.aria-busy]="list.isLoading()">
        <table class="table">
          <caption class="visually-hidden">Utilisateurs, page {{ result.page + 1 }} sur {{ result.totalPages }}</caption>
          <thead>
            <tr>
              <th scope="col">Utilisateur</th>
              <th scope="col">E-mail</th>
              <th scope="col">Rôle</th>
              <th scope="col">Inscrit le</th>
              <th scope="col">Statut</th>
              <th scope="col"><span class="visually-hidden">Action</span></th>
            </tr>
          </thead>
          <tbody>
            @for (user of result.content; track user.id) {
              <tr>
                <td><strong>{{ user.username }}</strong></td>
                <td>{{ user.email }}</td>
                <td><span class="badge" [class.badge-warning]="user.role === 'ADMIN'">{{ user.role === 'ADMIN' ? 'Admin' : 'Utilisateur' }}</span></td>
                <td>{{ user.createdAt | date: 'd MMM y' }}</td>
                <td>
                  <span class="badge" [class.badge-success]="user.enabled" [class.badge-danger]="!user.enabled">
                    <app-icon [name]="user.enabled ? 'check' : 'lock'" [size]="12" /> {{ user.enabled ? 'Actif' : 'Désactivé' }}
                  </span>
                </td>
                <td class="actions">
                  @if (user.id === meId()) {
                    <span class="muted small">Vous</span>
                  } @else {
                    <button type="button" class="btn btn-sm" [class.btn-danger]="user.enabled" [disabled]="busyId() === user.id" (click)="toggle(user)"
                            [attr.aria-label]="(user.enabled ? 'Désactiver ' : 'Réactiver ') + user.username">
                      {{ user.enabled ? 'Désactiver' : 'Réactiver' }}
                    </button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-pagination [page]="result.page" [totalPages]="result.totalPages" (pageChange)="page.set($event)" />
    }
  `,
  styleUrl: './admin.scss',
})
export class AdminUsersComponent {
  private readonly admin = inject(AdminService);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  private readonly auth = inject(AuthService);

  protected readonly page = signal(0);
  protected readonly busyId = signal<string | null>(null);
  protected readonly meId = () => this.auth.user()?.id;

  protected readonly list = rxResource({
    params: () => ({ page: this.page(), size: 20, sort: 'createdAt,desc' }),
    stream: ({ params }) => this.admin.users(params),
  });

  protected toggle(user: AdminUser): void {
    const enable = !user.enabled;
    this.confirm
      .confirm(
        enable
          ? { title: `Réactiver ${user.username} ?`, message: 'Le compte pourra de nouveau se connecter.', confirmLabel: 'Réactiver' }
          : { title: `Désactiver ${user.username} ?`, message: 'Le compte ne pourra plus se connecter et ses sessions en cours seront révoquées.', confirmLabel: 'Désactiver', danger: true },
      )
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.busyId.set(user.id);
          return this.admin.setEnabled(user.id, enable);
        }),
      )
      .subscribe({
        next: (updated) => {
          this.busyId.set(null);
          this.list.update((page) => page && { ...page, content: page.content.map((u) => (u.id === updated.id ? updated : u)) });
          this.toasts.success(updated.enabled ? 'Compte réactivé.' : 'Compte désactivé.');
        },
        error: (error: unknown) => {
          this.busyId.set(null);
          this.toasts.error(problemMessage(toProblem(error)));
        },
      });
  }

  protected errorMessage(): string {
    return problemMessage(toProblem(this.list.error()));
  }
}
