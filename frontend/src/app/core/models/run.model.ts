import { AlgorithmCode } from './algorithm.model';
import { IsoInstant } from './common.model';

/** POST /api/runs. Sorting runs carry `swaps`; pathfinding runs carry `visitedNodes` and `pathLength`. */
export interface RunRequest {
  algorithmCode: AlgorithmCode;
  scenarioId?: number;
  inputSize: number;
  comparisons: number;
  swaps?: number;
  visitedNodes?: number;
  pathLength?: number;
  durationMs: number;
}

export interface Run {
  id: number;
  algorithmCode: AlgorithmCode;
  scenarioId?: number;
  inputSize: number;
  comparisons: number;
  swaps?: number;
  visitedNodes?: number;
  pathLength?: number;
  durationMs: number;
  createdAt: IsoInstant;
}

/** GET /api/stats/algorithms */
export interface AlgorithmStats {
  algorithmCode: AlgorithmCode;
  totalRuns: number;
  sizeRanges: SizeRangeStats[];
}

export interface SizeRangeStats {
  range: string;
  minSize: number;
  maxSize: number;
  runsCount: number;
  avgComparisons?: number;
  avgSwaps?: number;
  avgVisitedNodes?: number;
  avgPathLength?: number;
  avgDurationMs?: number;
}

/** State of the POST /api/runs sent at the end of an animation. */
export type ReportStatus = 'idle' | 'saving' | 'saved' | 'error';
