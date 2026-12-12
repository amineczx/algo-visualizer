import { AlgorithmCode } from './algorithm.model';
import { IsoInstant } from './common.model';
import { QuestionType } from './quiz.model';
import { Role } from './user.model';

export interface AdminQuiz {
  id: number;
  algorithmCode: AlgorithmCode;
  title: string;
  description?: string;
  questions: AdminQuestion[];
  createdAt: IsoInstant;
  updatedAt: IsoInstant;
}

export interface AdminQuestion {
  id: number;
  position: number;
  type: QuestionType;
  prompt: string;
  explanation: string;
  choices: AdminChoice[];
}

export interface AdminChoice {
  id: number;
  position: number;
  label: string;
  correct: boolean;
}

export interface AdminQuizRequest {
  algorithmCode: AlgorithmCode;
  title: string;
  description?: string;
}

export interface AdminChoiceRequest {
  position?: number;
  label: string;
  correct?: boolean;
}

export interface AdminQuestionRequest {
  position?: number;
  type: QuestionType;
  prompt: string;
  explanation: string;
  /** 2 to 6 choices, exactly one correct. */
  choices: AdminChoiceRequest[];
}

export interface AdminUser {
  id: string;
  email: string;
  username: string;
  role: Role;
  enabled: boolean;
  createdAt: IsoInstant;
}

export const MIN_CHOICES = 2;
export const MAX_CHOICES = 6;
