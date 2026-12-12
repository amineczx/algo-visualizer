import { AlgorithmCode } from './algorithm.model';
import { IsoInstant } from './common.model';

export type InputType = 'ARRAY' | 'GRID';

/** Grid as stored by the back end: one string per row; '.' empty, '#' wall, 'S' start, 'E' end. */
export interface GridData {
  cells: string[];
}

export type ScenarioInputData = number[] | GridData;

export interface ScenarioRequest {
  algorithmCode: AlgorithmCode;
  title: string;
  inputType: InputType;
  inputData: ScenarioInputData;
  isPublic: boolean;
}

export interface Scenario {
  id: number;
  title: string;
  algorithmCode: AlgorithmCode;
  inputType: InputType;
  inputData: ScenarioInputData;
  inputSize: number;
  isPublic: boolean;
  ownerUsername: string;
  createdAt: IsoInstant;
  updatedAt: IsoInstant;
}

/** Same limits as scenario/ScenarioInputValidator.java. */
export const ARRAY_MIN_SIZE = 5;
export const ARRAY_MAX_SIZE = 200;
export const ARRAY_MIN_VALUE = 1;
export const ARRAY_MAX_VALUE = 1000;
export const GRID_MIN_SIZE = 2;
export const GRID_MAX_SIZE = 50;
export const SCENARIO_TITLE_MAX = 100;

export function isGridData(data: ScenarioInputData): data is GridData {
  return !Array.isArray(data);
}
