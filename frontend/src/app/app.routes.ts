import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/auth/auth.guards';

/** Every page is lazy loaded (its own JS chunk, downloaded on first visit). */

export const routes: Routes = [
  // public
  {
    path: '',
    pathMatch: 'full',
    title: 'Visualiseur de tris',
    loadComponent: () =>
      import('./features/visualizer/visualizer-page.component').then(
        (m) => m.VisualizerPageComponent,
      ),
  },
  {
    path: 'dijkstra',
    title: 'Dijkstra',
    loadComponent: () =>
      import('./features/pathfinding/pathfinding-page.component').then(
        (m) => m.PathfindingPageComponent,
      ),
  },
  {
    path: 'gallery',
    title: 'Galerie publique',
    loadComponent: () =>
      import('./features/scenarios/gallery-page.component').then((m) => m.GalleryPageComponent),
  },
  {
    path: 'scenarios/:id',
    title: 'Scénario',
    loadComponent: () =>
      import('./features/scenarios/scenario-page.component').then((m) => m.ScenarioPageComponent),
  },
  {
    path: 'stats',
    title: 'Statistiques',
    loadComponent: () =>
      import('./features/stats/stats-page.component').then((m) => m.StatsPageComponent),
  },
  {
    path: 'quiz',
    title: 'Quiz',
    loadComponent: () =>
      import('./features/quiz/quiz-list-page.component').then((m) => m.QuizListPageComponent),
  },
  {
    path: 'quiz/attempts',
    canActivate: [authGuard],
    title: 'Mes tentatives',
    loadComponent: () =>
      import('./features/quiz/quiz-attempts-page.component').then(
        (m) => m.QuizAttemptsPageComponent,
      ),
  },
  {
    path: 'quiz/:id',
    title: 'Quiz',
    loadComponent: () =>
      import('./features/quiz/quiz-play-page.component').then((m) => m.QuizPlayPageComponent),
  },
  {
    path: 'leaderboard',
    title: 'Classement',
    loadComponent: () =>
      import('./features/leaderboard/leaderboard-page.component').then(
        (m) => m.LeaderboardPageComponent,
      ),
  },

  // guests only
  {
    path: 'login',
    title: 'Connexion',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    path: 'register',
    title: 'Inscription',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register-page.component').then((m) => m.RegisterPageComponent),
  },

  // signed-in users
  {
    path: 'progress',
    canActivate: [authGuard],
    title: 'Ma progression',
    loadComponent: () =>
      import('./features/progress/progress-page.component').then((m) => m.ProgressPageComponent),
  },
  {
    path: 'history',
    canActivate: [authGuard],
    title: 'Mon historique',
    loadComponent: () =>
      import('./features/history/history-page.component').then((m) => m.HistoryPageComponent),
  },
  {
    path: 'my-scenarios',
    canActivate: [authGuard],
    title: 'Mes scénarios',
    loadComponent: () =>
      import('./features/scenarios/my-scenarios-page.component').then(
        (m) => m.MyScenariosPageComponent,
      ),
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    title: 'Mon profil',
    loadComponent: () =>
      import('./features/profile/profile-page.component').then((m) => m.ProfilePageComponent),
  },

  // administrators
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/admin/admin-layout.component').then((m) => m.AdminLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'quizzes' },
      {
        path: 'quizzes',
        title: 'Administration · Quiz',
        loadComponent: () => import('./features/admin/admin-quizzes.component').then((m) => m.AdminQuizzesComponent),
      },
      {
        path: 'quizzes/new',
        title: 'Administration · Nouveau quiz',
        loadComponent: () => import('./features/admin/admin-quiz-editor.component').then((m) => m.AdminQuizEditorComponent),
      },
      {
        path: 'quizzes/:id',
        title: 'Administration · Quiz',
        loadComponent: () => import('./features/admin/admin-quiz-editor.component').then((m) => m.AdminQuizEditorComponent),
      },
      {
        path: 'users',
        title: 'Administration · Utilisateurs',
        loadComponent: () => import('./features/admin/admin-users.component').then((m) => m.AdminUsersComponent),
      },
    ],
  },

  {
    path: '**',
    title: 'Page introuvable',
    loadComponent: () =>
      import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
