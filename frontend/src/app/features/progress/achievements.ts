import { AlgorithmCode, AlgorithmProgress, Progress, SORTING_CODES } from '../../core/models';
import { IconName } from '../../shared/components/icon.component';

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: IconName;
  earned: boolean;
}

/** Badges derived from the progress returned by the API (no extra endpoint needed). */
export function computeBadges(progress: Progress): Badge[] {
  const algos = progress.algorithms;
  const byCode = (code: AlgorithmCode) => algos.find((a) => a.algorithmCode === code);
  const sorts = SORTING_CODES.map(byCode).filter((a): a is AlgorithmProgress => !!a);
  return [
    { id: 'first-run', title: 'Premiers pas', description: 'Terminer une première animation.', icon: 'play', earned: algos.some((a) => a.runsCount > 0) },
    { id: 'explorer', title: 'Explorateur', description: 'Faire tourner chaque algorithme au moins une fois.', icon: 'search', earned: algos.length > 0 && algos.every((a) => a.runsCount > 0) },
    { id: 'first-quiz', title: 'Premier quiz réussi', description: 'Atteindre le seuil de réussite à un quiz.', icon: 'book', earned: algos.some((a) => (a.bestQuizScore ?? 0) >= a.passingScore) },
    { id: 'perfect', title: 'Sans faute', description: 'Obtenir 100 % à un quiz.', icon: 'sparkles', earned: algos.some((a) => a.bestQuizScore === 100) },
    { id: 'sort-master', title: 'Maître des tris', description: 'Maîtriser les cinq algorithmes de tri.', icon: 'bars', earned: sorts.length === SORTING_CODES.length && sorts.every((a) => a.completed) },
    { id: 'pathfinder', title: 'Éclaireur', description: 'Maîtriser Dijkstra.', icon: 'grid', earned: byCode('DIJKSTRA')?.completed ?? false },
    { id: 'graduate', title: 'Diplômé', description: 'Maîtriser tous les algorithmes.', icon: 'award', earned: progress.totalAlgorithms > 0 && progress.completedCount === progress.totalAlgorithms },
  ];
}

export interface Suggestion {
  algorithm: AlgorithmProgress;
  /** What remains to complete it. */
  todo: string[];
}

/**
 * Next algorithm to work on: the unfinished one closest to completion (finishing what was started
 * motivates more); among untouched ones, the catalogue order (simplest sorts first).
 */
export function suggestNext(progress: Progress): Suggestion | null {
  const pending = progress.algorithms.filter((a) => !a.completed);
  if (pending.length === 0) return null;
  const algorithm = [...pending].sort((a, b) => b.completionPercentage - a.completionPercentage)[0];
  const todo: string[] = [];
  const runsLeft = algorithm.requiredRuns - algorithm.runsCount;
  if (runsLeft > 0) todo.push(`terminer ${runsLeft} animation${runsLeft > 1 ? 's' : ''}`);
  if ((algorithm.bestQuizScore ?? 0) < algorithm.passingScore) todo.push(`réussir le quiz (≥ ${algorithm.passingScore} %)`);
  return { algorithm, todo };
}
