import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { ThemeService } from '../theme/theme.service';
import { IconComponent, IconName } from '../../shared/components/icon.component';

interface NavLink {
  path: string;
  label: string;
  icon: IconName;
  exact?: boolean;
}

@Component({
  selector: 'app-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, IconComponent],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  protected readonly theme = inject(ThemeService);

  protected readonly menuOpen = signal(false);

  protected readonly links: readonly NavLink[] = [
    { path: '/', label: 'Tris', icon: 'bars', exact: true },
    { path: '/dijkstra', label: 'Dijkstra', icon: 'grid' },
    { path: '/gallery', label: 'Galerie', icon: 'globe' },
    { path: '/stats', label: 'Statistiques', icon: 'chart' },
    { path: '/quiz', label: 'Quiz', icon: 'book' },
    { path: '/leaderboard', label: 'Classement', icon: 'trophy' },
  ];

  constructor() {
    // the mobile menu closes after every navigation
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.menuOpen.set(false));
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }
}
