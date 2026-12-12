import { AlgorithmCode } from './algorithm.model';
import { IsoInstant } from './common.model';

/** GET /api/progress/me */
export interface Progress {
  overallPercentage: number;
  completedCount: number;
  totalAlgorithms: number;
  algorithms: AlgorithmProgress[];
}

export interface AlgorithmProgress {
  algorithmCode: AlgorithmCode;
  algorithmName: string;
  runsCount: number;
  requiredRuns: number;
  bestQuizScore?: number;
  passingScore: number;
  completed: boolean;
  completionPercentage: number;
  lastActivityAt?: IsoInstant;
}
