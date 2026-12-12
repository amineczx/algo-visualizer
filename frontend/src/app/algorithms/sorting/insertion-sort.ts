import { SortTracer } from './sort-tracer';
import { SortGenerator } from './sort.types';

/**
 * Insertion sort, written with adjacent swaps so that the element visibly sinks into the sorted
 * prefix. O(n) on a sorted array, O(n²) on a reversed one. Stable (strict comparison).
 */
export function* insertionSort(input: readonly number[]): SortGenerator {
  const t = new SortTracer(input);
  for (let i = 1; i < t.length; i++) {
    for (let j = i; j > 0 && (yield* t.greater(j - 1, j)); j--) {
      yield* t.swap(j - 1, j);
    }
  }
  yield* t.markRemaining();
  return t.result();
}
