import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { IconComponent } from '../../shared/components/icon.component';

@Component({
  selector: 'app-admin-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  template: `
    <section class="page">
      <header class="page-header">
        <div>
          <p class="eyebrow"><app-icon name="shield" [size]="14" /> Administration</p>
          <h1>Back-office</h1>
        </div>
        <nav class="segmented" aria-label="Sections d'administration">
          <a routerLink="quizzes" routerLinkActive="active" ariaCurrentWhenActive="page"><app-icon name="book" [size]="16" /> Quiz</a>
          <a routerLink="users" routerLinkActive="active" ariaCurrentWhenActive="page"><app-icon name="user" [size]="16" /> Utilisateurs</a>
        </nav>
      </header>
      <router-outlet />
    </section>
  `,
})
export class AdminLayoutComponent {}
