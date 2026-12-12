import { SortTracer } from './sort-tracer';
import { SortGenerator } from './sort.types';

/**
 * Selection sort: each pass selects the minimum of the unsorted part and swaps it into place.
 * Always n(n-1)/2 comparisons, at most n-1 swaps. Not stable.
 */
export function* selectionSort(input: readonly number[]): SortGenerator {
  const t = new SortTracer(input);
  for (let i = 0; i < t.length - 1; i++) {
    let min = i;
    for (let j = i + 1; j < t.length; j++) {
      if (yield* t.less(j, min)) {
        min = j;
      }
    }
    if (min !== i) {
      yield* t.swap(i, min);
    }
    yield* t.markSorted([i]);
  }
  yield* t.markRemaining();
  return t.result();
}
