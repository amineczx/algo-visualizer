import { Dialog } from '@angular/cdk/dialog';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { EMPTY, Observable, filter, switchMap, tap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ScenarioService } from '../../core/api/scenario.service';
import { problemMessage, toProblem } from '../../core/errors/problem';
import { Scenario, ScenarioRequest } from '../../core/models';
import { ToastService } from '../../core/notifications/toast.service';
import { ScenarioDialogComponent, ScenarioDialogData, ScenarioDialogResult } from './scenario-dialog.component';

/** UI flows around scenarios shared by several pages: save (from a visualizer) and rename. */
@Injectable({ providedIn: 'root' })
export class ScenarioActions {
  private readonly dialog = inject(Dialog);
  private readonly scenarios = inject(ScenarioService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);

  /**
   * Asks for a title and saves the current input. Visitors are invited to sign in first (the
   * current page is kept as return URL). Emits the created scenario.
   */
  save(input: Omit<ScenarioRequest, 'title' | 'isPublic'>, suggestedTitle: string): Observable<Scenario> {
    if (!this.auth.isAuthenticated()) {
      this.toasts.info('Connectez-vous pour sauvegarder vos scénarios.');
      void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return EMPTY;
    }
    return this.ask({ heading: 'Sauvegarder ce scénario', submitLabel: 'Sauvegarder', title: suggestedTitle, isPublic: false, showVisibility: true }).pipe(
      switchMap((result) => this.scenarios.create({ ...input, ...result })),
      tap({
        next: () => this.toasts.success('Scénario sauvegardé. Retrouvez-le dans « Mes scénarios ».'),
        error: (error: unknown) => this.toasts.error(problemMessage(toProblem(error))),
      }),
    );
  }

  rename(scenario: Scenario): Observable<Scenario> {
    return this.ask({ heading: 'Renommer le scénario', submitLabel: 'Renommer', title: scenario.title, isPublic: scenario.isPublic, showVisibility: false }).pipe(
      filter((result) => result.title !== scenario.title),
      switchMap((result) => this.scenarios.patch(scenario, { title: result.title })),
      tap({
        next: () => this.toasts.success('Scénario renommé.'),
        error: (error: unknown) => this.toasts.error(problemMessage(toProblem(error))),
      }),
    );
  }

  /** Absolute shareable URL of a scenario. */
  shareUrl(scenario: Pick<Scenario, 'id'>): string {
    return new URL(this.router.serializeUrl(this.router.createUrlTree(['/scenarios', scenario.id])), window.location.origin).toString();
  }

  copyLink(scenario: Pick<Scenario, 'id'>): void {
    const url = this.shareUrl(scenario);
    if (!navigator.clipboard) {
      this.toasts.info(url);
      return;
    }
    navigator.clipboard.writeText(url).then(
      () => this.toasts.success('Lien copié dans le presse-papiers.'),
      () => this.toasts.info(url),
    );
  }

  private ask(data: ScenarioDialogData): Observable<ScenarioDialogResult> {
    return this.dialog
      .open<ScenarioDialogResult, ScenarioDialogData>(ScenarioDialogComponent, { data, autoFocus: '#scenario-title', restoreFocus: true })
      .closed.pipe(filter((result): result is ScenarioDialogResult => !!result));
  }
}
