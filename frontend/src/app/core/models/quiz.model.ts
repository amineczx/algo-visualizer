import { AlgorithmCode } from './algorithm.model';
import { IsoInstant } from './common.model';
import { AlgorithmProgress } from './progress.model';

export type QuestionType = 'COMPLEXITY' | 'STABILITY' | 'NEXT_STEP';

/** GET /api/quizzes: the correct answers are never sent to the client. */
export interface Quiz {
  id: number;
  algorithmCode: AlgorithmCode;
  title: string;
  description?: string;
  questionCount: number;
  questions: QuizQuestion[];
}

export interface QuizQuestion {
  id: number;
  position: number;
  type: QuestionType;
  prompt: string;
  choices: QuizChoice[];
}

export interface QuizChoice {
  id: number;
  position: number;
  label: string;
}

export interface AttemptRequest {
  answers: { questionId: number; choiceId: number }[];
}

export interface AttemptResult {
  attemptId: number;
  quizId: number;
  algorithmCode: AlgorithmCode;
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  results: QuestionResult[];
  progress: AlgorithmProgress;
  createdAt: IsoInstant;
}

export interface QuestionResult {
  questionId: number;
  /** Absent when the question was not answered. */
  selectedChoiceId?: number;
  correctChoiceId: number;
  correct: boolean;
  explanation: string;
}

export interface AttemptSummary {
  id: number;
  quizId: number;
  quizTitle: string;
  algorithmCode: AlgorithmCode;
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  createdAt: IsoInstant;
}

export const QUESTION_TYPE_LABELS: Readonly<Record<QuestionType, string>> = {
  COMPLEXITY: 'Complexité',
  STABILITY: 'Propriétés',
  NEXT_STEP: 'Étape suivante',
};
