export type SortingAlgorithmCode = 'BUBBLE_SORT' | 'SELECTION_SORT' | 'INSERTION_SORT' | 'MERGE_SORT' | 'QUICK_SORT';
export type PathfindingAlgorithmCode = 'DIJKSTRA';
export type AlgorithmCode = SortingAlgorithmCode | PathfindingAlgorithmCode;
export type AlgorithmCategory = 'SORTING' | 'PATHFINDING';

export const SORTING_CODES: readonly SortingAlgorithmCode[] = [
  'BUBBLE_SORT',
  'SELECTION_SORT',
  'INSERTION_SORT',
  'MERGE_SORT',
  'QUICK_SORT',
];

export const ALGORITHM_CODES: readonly AlgorithmCode[] = [...SORTING_CODES, 'DIJKSTRA'];

/** Fallback labels, used before GET /api/algorithms answers or when it fails. */
export const ALGORITHM_LABELS: Readonly<Record<AlgorithmCode, string>> = {
  BUBBLE_SORT: 'Tri à bulles',
  SELECTION_SORT: 'Tri par sélection',
  INSERTION_SORT: 'Tri par insertion',
  MERGE_SORT: 'Tri fusion',
  QUICK_SORT: 'Tri rapide',
  DIJKSTRA: 'Dijkstra',
};

export function isSortingCode(code: string): code is SortingAlgorithmCode {
  return (SORTING_CODES as readonly string[]).includes(code);
}

/** GET /api/algorithms */
export interface Algorithm {
  code: AlgorithmCode;
  name: string;
  category: AlgorithmCategory;
  timeComplexity: { best: string; average: string; worst: string };
  spaceComplexity: string;
  /** Absent for pathfinding algorithms. */
  stable?: boolean;
  description: string;
}
