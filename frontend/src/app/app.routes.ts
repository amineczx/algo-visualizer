import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/auth/auth.guards';

/**
 * Every page is lazy loaded (its own JS chunk, downloaded on first visit). Pages that are not built
 * yet point to a placeholder.
 */
const placeholder = () =>
  import('./shared/components/page-placeholder.component').then((m) => m.PagePlaceholderComponent);

export const routes: Routes = [
  // public
  {
    path: '',
    pathMatch: 'full',
    title: 'Visualiseur de tris',
    loadComponent: () =>
      import('./features/visualizer/visualizer-page.component').then((m) => m.VisualizerPageComponent),
  },
  {
    path: 'dijkstra',
    title: 'Dijkstra',
    loadComponent: () =>
      import('./features/pathfinding/pathfinding-page.component').then((m) => m.PathfindingPageComponent),
  },
  { path: 'gallery', title: 'Galerie publique', loadComponent: placeholder },
  { path: 'scenarios/:id', title: 'Scénario', loadComponent: placeholder },
  { path: 'stats', title: 'Statistiques', loadComponent: placeholder },
  { path: 'quiz', title: 'Quiz', loadComponent: placeholder },
  { path: 'leaderboard', title: 'Classement', loadComponent: placeholder },

  // guests only
  {
    path: 'login',
    title: 'Connexion',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    path: 'register',
    title: 'Inscription',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register-page.component').then((m) => m.RegisterPageComponent),
  },

  // signed-in users
  { path: 'progress', canActivate: [authGuard], title: 'Ma progression', loadComponent: placeholder },
  { path: 'history', canActivate: [authGuard], title: 'Mon historique', loadComponent: placeholder },
  { path: 'my-scenarios', canActivate: [authGuard], title: 'Mes scénarios', loadComponent: placeholder },
  { path: 'profile', canActivate: [authGuard], title: 'Mon profil', loadComponent: placeholder },

  // administrators
  { path: 'admin', canActivate: [adminGuard], title: 'Administration', loadComponent: placeholder },

  {
    path: '**',
    title: 'Page introuvable',
    loadComponent: () => import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
