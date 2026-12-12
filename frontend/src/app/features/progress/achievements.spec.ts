import { AlgorithmProgress, Progress } from '../../core/models';
import { computeBadges, suggestNext } from './achievements';

const algo = (code: AlgorithmProgress['algorithmCode'], patch: Partial<AlgorithmProgress> = {}): AlgorithmProgress => ({
  algorithmCode: code, algorithmName: code, runsCount: 0, requiredRuns: 3, passingScore: 80, completed: false, completionPercentage: 0, ...patch,
});

const progress = (algorithms: AlgorithmProgress[]): Progress => ({
  algorithms, totalAlgorithms: algorithms.length, completedCount: algorithms.filter((a) => a.completed).length, overallPercentage: 0,
});

describe('achievements', () => {
  const codes = ['BUBBLE_SORT', 'SELECTION_SORT', 'INSERTION_SORT', 'MERGE_SORT', 'QUICK_SORT', 'DIJKSTRA'] as const;

  it('earns nothing for a new account', () => {
    expect(computeBadges(progress(codes.map((c) => algo(c)))).filter((b) => b.earned)).toEqual([]);
  });

  it('earns badges from runs, quiz scores and completion', () => {
    const p = progress([
      algo('BUBBLE_SORT', { runsCount: 4, bestQuizScore: 100, completed: true, completionPercentage: 100 }),
      ...codes.slice(1).map((c) => algo(c)),
    ]);
    const earned = computeBadges(p).filter((b) => b.earned).map((b) => b.id);
    expect(earned).toEqual(['first-run', 'first-quiz', 'perfect']);

    const all = progress(codes.map((c) => algo(c, { runsCount: 3, bestQuizScore: 90, completed: true, completionPercentage: 100 })));
    expect(computeBadges(all).every((b) => b.id === 'perfect' || b.earned)).toBe(true);
  });

  it('suggests the unfinished algorithm closest to completion, with what is left', () => {
    const p = progress([
      algo('BUBBLE_SORT', { completed: true, completionPercentage: 100 }),
      algo('SELECTION_SORT', { runsCount: 1, completionPercentage: 17 }),
      algo('INSERTION_SORT', { runsCount: 3, completionPercentage: 50 }),
    ]);
    expect(suggestNext(p)).toEqual({ algorithm: p.algorithms[2], todo: ['réussir le quiz (≥ 80 %)'] });
  });

  it('follows the catalogue order between untouched algorithms and stops when all are done', () => {
    const p = progress(codes.map((c) => algo(c)));
    expect(suggestNext(p)?.algorithm.algorithmCode).toBe('BUBBLE_SORT');
    expect(suggestNext(p)?.todo).toEqual(['terminer 3 animations', 'réussir le quiz (≥ 80 %)']);
    expect(suggestNext(progress([algo('DIJKSTRA', { completed: true })]))).toBeNull();
  });
});
