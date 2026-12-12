/**
 * Step produced by a sorting generator.
 *
 * - `compare`    : the values at `indices` are compared
 * - `swap`       : the values at the two `indices` are exchanged
 * - `overwrite`  : `values[k]` is written at `indices[k]` (merge sort); `previous[k]` is the value it
 *                  replaced, so that the step can be undone
 * - `markSorted` : the elements at `indices` are at their final position
 *
 * `array` is a read-only view of the working array AFTER the step: it is the live array of the
 * generator, valid while the step is being consumed (copy it to keep it). Storing a copy per step
 * would cost O(steps x n) memory, about 30 000 x 200 numbers for a bubble sort of 200 values.
 */
export type SortStepType = 'compare' | 'swap' | 'overwrite' | 'markSorted';

export interface SortMetrics {
  comparisons: number;
  /** Swaps, or writes for merge sort (sent to the API as `swaps`). */
  swaps: number;
}

export interface SortStep extends SortMetrics {
  type: SortStepType;
  indices: readonly number[];
  array: readonly number[];
  values?: readonly number[];
  previous?: readonly number[];
  /** Index of the current pivot (quick sort). */
  pivot?: number;
}

export interface SortResult {
  array: number[];
  metrics: SortMetrics;
}

export type SortGenerator = Generator<SortStep, SortResult, void>;

export type SortFunction = (input: readonly number[]) => SortGenerator;
