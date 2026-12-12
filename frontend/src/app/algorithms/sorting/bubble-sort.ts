import { SortTracer } from './sort-tracer';
import { SortGenerator } from './sort.types';

/**
 * Bubble sort with early exit: each pass carries the largest remaining value to the end; a pass
 * without any swap proves the array is sorted. O(n) on a sorted array, O(n²) otherwise. Stable.
 */
export function* bubbleSort(input: readonly number[]): SortGenerator {
  const t = new SortTracer(input);
  for (let end = t.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      if (yield* t.greater(i, i + 1)) {
        yield* t.swap(i, i + 1);
        swapped = true;
      }
    }
    yield* t.markSorted([end]);
    if (!swapped) {
      break;
    }
  }
  yield* t.markRemaining();
  return t.result();
}
