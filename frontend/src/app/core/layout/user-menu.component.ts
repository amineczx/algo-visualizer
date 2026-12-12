import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { ToastService } from '../notifications/toast.service';
import { IconComponent, IconName } from '../../shared/components/icon.component';

interface MenuLink {
  path: string;
  label: string;
  icon: IconName;
}

/** Account button of the header: a disclosure menu (Escape and click outside close it). */
@Component({
  selector: 'app-user-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent],
  template: `
    @if (auth.user(); as user) {
      <button
        type="button"
        class="trigger"
        (click)="open.set(!open())"
        [attr.aria-expanded]="open()"
        aria-controls="user-menu"
        aria-haspopup="true"
      >
        <span class="avatar" aria-hidden="true">{{ initial() }}</span>
        <span class="name">{{ user.username }}</span>
        <app-icon name="chevronDown" [size]="16" />
      </button>
      @if (open()) {
        <div class="menu card" id="user-menu">
          <p class="who">
            <strong>{{ user.username }}</strong>
            <span class="muted">{{ user.email }}</span>
          </p>
          <ul>
            @for (link of links(); track link.path) {
              <li>
                <a [routerLink]="link.path" (click)="open.set(false)"><app-icon [name]="link.icon" [size]="16" /> {{ link.label }}</a>
              </li>
            }
            <li class="sep">
              <button type="button" (click)="logout()"><app-icon name="logOut" [size]="16" /> Déconnexion</button>
            </li>
          </ul>
        </div>
      }
    } @else if (auth.status() !== 'unknown') {
      <a routerLink="/login" class="btn btn-primary btn-sm">Connexion</a>
    }
  `,
  styleUrl: './user-menu.component.scss',
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'open.set(false)',
  },
})
export class UserMenuComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly host = inject(ElementRef<HTMLElement>);

  protected readonly open = signal(false);
  protected readonly initial = computed(() => (this.auth.user()?.username ?? '?').charAt(0).toUpperCase());

  protected readonly links = computed<MenuLink[]>(() => [
    { path: '/progress', label: 'Progression', icon: 'target' },
    { path: '/history', label: 'Historique', icon: 'history' },
    { path: '/my-scenarios', label: 'Scénarios', icon: 'folder' },
    { path: '/profile', label: 'Profil', icon: 'user' },
    ...(this.auth.isAdmin() ? [{ path: '/admin', label: 'Administration', icon: 'shield' as IconName }] : []),
  ]);

  protected onDocumentClick(event: MouseEvent): void {
    if (this.open() && event.target instanceof Node && !this.host.nativeElement.contains(event.target)) {
      this.open.set(false);
    }
  }

  protected logout(): void {
    this.open.set(false);
    this.auth.logout().subscribe(() => {
      this.toasts.info('Vous êtes déconnecté.');
      void this.router.navigateByUrl('/');
    });
  }
}
