import { IsoInstant } from './common.model';

export type LeaderboardPeriod = 'WEEK' | 'MONTH' | 'ALL';

export interface Leaderboard {
  period: LeaderboardPeriod;
  /** Absent for ALL. */
  since?: IsoInstant;
  entries: LeaderboardEntry[];
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  totalScore: number;
  quizzesPlayed: number;
}
