import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { AdminService } from '../../core/api/admin.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { ALGORITHM_LABELS, AdminQuiz } from '../../core/models';
import { ToastService } from '../../core/notifications/toast.service';
import { ConfirmService } from '../../shared/components/confirm.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { IconComponent } from '../../shared/components/icon.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';

@Component({
  selector: 'app-admin-quizzes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EmptyStateComponent, PaginationComponent, SkeletonComponent, IconComponent],
  template: `
    <div class="toolbar">
      <h2 class="card-title">Quiz</h2>
      <a class="btn btn-primary" routerLink="new"><app-icon name="plus" [size]="16" /> Nouveau quiz</a>
    </div>
    @if (list.isLoading() && !list.hasValue()) {
      <div class="card"><app-skeleton [lines]="6" height="22px" /></div>
    } @else if (list.error()) {
      <div class="card">
        <app-empty-state icon="alert" tone="error" title="Impossible de charger les quiz" [message]="errorMessage()">
          <button type="button" class="btn" (click)="list.reload()">Réessayer</button>
        </app-empty-state>
      </div>
    } @else if (list.value(); as result) {
      @if (result.content.length === 0) {
        <div class="card">
          <app-empty-state icon="book" title="Aucun quiz" message="Créez le premier quiz.">
            <a class="btn btn-primary" routerLink="new">Nouveau quiz</a>
          </app-empty-state>
        </div>
      } @else {
        <div class="card table-wrap">
          <table class="table">
            <caption class="visually-hidden">Liste des quiz</caption>
            <thead>
              <tr>
                <th scope="col">Titre</th>
                <th scope="col">Algorithme</th>
                <th scope="col" class="num">Questions</th>
                <th scope="col"><span class="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              @for (quiz of result.content; track quiz.id) {
                <tr>
                  <td><a [routerLink]="[quiz.id]">{{ quiz.title }}</a></td>
                  <td>{{ labels[quiz.algorithmCode] }}</td>
                  <td class="num">{{ quiz.questions.length }}</td>
                  <td class="actions">
                    <a class="btn btn-sm" [routerLink]="[quiz.id]" [attr.aria-label]="'Modifier ' + quiz.title"><app-icon name="edit" [size]="14" /> Modifier</a>
                    <button type="button" class="btn btn-sm btn-icon btn-danger" (click)="remove(quiz)" [disabled]="busyId() === quiz.id" [attr.aria-label]="'Supprimer ' + quiz.title" title="Supprimer">
                      <app-icon name="trash" [size]="14" />
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [page]="result.page" [totalPages]="result.totalPages" (pageChange)="page.set($event)" />
      }
    }
  `,
  styleUrl: './admin.scss',
})
export class AdminQuizzesComponent {
  private readonly admin = inject(AdminService);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);

  protected readonly labels = ALGORITHM_LABELS;
  protected readonly page = signal(0);
  protected readonly busyId = signal<number | null>(null);

  protected readonly list = rxResource({
    params: () => ({ page: this.page(), size: 20, sort: 'id,asc' }),
    stream: ({ params }) => this.admin.quizzes(params),
  });

  protected remove(quiz: AdminQuiz): void {
    this.confirm
      .confirm({
        title: 'Supprimer ce quiz ?',
        message: `« ${quiz.title} », ses ${quiz.questions.length} questions et toutes les tentatives des joueurs seront supprimés.`,
        confirmLabel: 'Supprimer',
        danger: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.busyId.set(quiz.id);
          return this.admin.deleteQuiz(quiz.id);
        }),
      )
      .subscribe({
        next: () => {
          this.busyId.set(null);
          this.toasts.success('Quiz supprimé.');
          this.list.reload();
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
