import type { SortingAlgorithmCode } from '../../core/models/algorithm.model';
import { bubbleSort } from './bubble-sort';
import { insertionSort } from './insertion-sort';
import { mergeSort } from './merge-sort';
import { quickSort } from './quick-sort';
import { SortFunction, SortResult, SortStep } from './sort.types';
import { selectionSort } from './selection-sort';

export * from './sort.types';
export { bubbleSort, insertionSort, mergeSort, quickSort, selectionSort };

export const SORTING_ALGORITHMS: Readonly<Record<SortingAlgorithmCode, SortFunction>> = {
  BUBBLE_SORT: bubbleSort,
  SELECTION_SORT: selectionSort,
  INSERTION_SORT: insertionSort,
  MERGE_SORT: mergeSort,
  QUICK_SORT: quickSort,
};

/** A step without the live array view: small enough to keep the whole run in memory. */
export type RecordedSortStep = Omit<SortStep, 'array'>;

export interface SortRecording {
  initial: readonly number[];
  steps: readonly RecordedSortStep[];
  result: SortResult;
}

/**
 * Runs a sorting generator to completion and keeps every step. Recording up front gives the total
 * number of steps (progress bar), the final metrics, and lets the playback move backwards.
 */
export function recordSort(sort: SortFunction, input: readonly number[]): SortRecording {
  const generator = sort(input);
  const steps: RecordedSortStep[] = [];
  for (;;) {
    const next = generator.next();
    if (next.done) {
      return { initial: [...input], steps, result: next.value };
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { array: _array, ...compact } = next.value;
    steps.push(compact);
  }
}
