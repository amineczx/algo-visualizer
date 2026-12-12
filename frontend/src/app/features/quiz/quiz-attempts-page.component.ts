import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { QuizService } from '../../core/api/quiz.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { ALGORITHM_LABELS } from '../../core/models';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { IconComponent } from '../../shared/components/icon.component';
import { PaginationComponent } from '../../shared/components/pagination.component';
import { SkeletonComponent } from '../../shared/components/skeleton.component';

@Component({
  selector: 'app-quiz-attempts-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, EmptyStateComponent, PaginationComponent, SkeletonComponent, IconComponent],
  template: `
    <section class="page">
      <header class="page-header">
        <div>
          <h1>Mes tentatives</h1>
          <p>Tous vos passages de quiz, du plus récent au plus ancien. Seul le meilleur score compte pour la progression.</p>
        </div>
        <a class="btn" routerLink="/quiz"><app-icon name="book" [size]="16" /> Tous les quiz</a>
      </header>

      @if (attempts.isLoading() && !attempts.hasValue()) {
        <div class="card"><app-skeleton [lines]="6" height="22px" /></div>
      } @else if (attempts.error()) {
        <div class="card">
          <app-empty-state icon="alert" tone="error" title="Impossible de charger vos tentatives" [message]="errorMessage()">
            <button type="button" class="btn" (click)="attempts.reload()">Réessayer</button>
          </app-empty-state>
        </div>
      } @else if (attempts.value(); as result) {
        @if (result.content.length === 0) {
          <div class="card">
            <app-empty-state icon="book" title="Aucune tentative" message="Lancez un quiz pour tester vos connaissances.">
              <a class="btn btn-primary" routerLink="/quiz">Choisir un quiz</a>
            </app-empty-state>
          </div>
        } @else {
          <div class="card table-wrap">
            <table class="table">
              <caption class="visually-hidden">Mes tentatives de quiz</caption>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Quiz</th>
                  <th scope="col">Algorithme</th>
                  <th scope="col" class="num">Score</th>
                  <th scope="col">Résultat</th>
                  <th scope="col"><span class="visually-hidden">Action</span></th>
                </tr>
              </thead>
              <tbody>
                @for (a of result.content; track a.id) {
                  <tr>
                    <td>{{ a.createdAt | date: 'd MMM y, HH:mm' }}</td>
                    <td>{{ a.quizTitle }}</td>
                    <td>{{ labels[a.algorithmCode] }}</td>
                    <td class="num">{{ a.score }} / {{ a.maxScore }} ({{ a.percentage }} %)</td>
                    <td>
                      <span class="badge" [class.badge-success]="a.passed" [class.badge-warning]="!a.passed">
                        <app-icon [name]="a.passed ? 'check' : 'x'" [size]="12" /> {{ a.passed ? 'Réussi' : 'Échoué' }}
                      </span>
                    </td>
                    <td><a class="btn btn-sm" [routerLink]="['/quiz', a.quizId]" [attr.aria-label]="'Rejouer ' + a.quizTitle">Rejouer</a></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-pagination [page]="result.page" [totalPages]="result.totalPages" (pageChange)="page.set($event)" />
        }
      }
    </section>
  `,
  styles: `
    .table-wrap { overflow-x: auto; padding: 0; }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  `,
})
export class QuizAttemptsPageComponent {
  private readonly quizzes = inject(QuizService);
  protected readonly labels = ALGORITHM_LABELS;
  protected readonly page = signal(0);

  protected readonly attempts = rxResource({
    params: () => ({ page: this.page(), size: 15, sort: 'createdAt,desc' }),
    stream: ({ params }) => this.quizzes.myAttempts(params),
  });

  protected errorMessage(): string {
    return problemMessage(toProblem(this.attempts.error()));
  }
}
