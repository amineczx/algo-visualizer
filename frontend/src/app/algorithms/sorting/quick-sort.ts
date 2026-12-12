import { SortTracer } from './sort-tracer';
import { SortGenerator, SortStep } from './sort.types';

/**
 * Quick sort with the Lomuto partition (last element as pivot), the scheme used in the quizzes.
 * O(n log n) on average, O(n²) on an already sorted array. Not stable.
 */
export function* quickSort(input: readonly number[]): SortGenerator {
  const t = new SortTracer(input);
  yield* sortRange(t, 0, t.length - 1);
  yield* t.markRemaining();
  return t.result();
}

function* sortRange(t: SortTracer, lo: number, hi: number): Generator<SortStep, void, void> {
  if (lo > hi) {
    return;
  }
  if (lo === hi) {
    yield* t.markSorted([lo]);
    return;
  }
  const p = yield* partition(t, lo, hi);
  yield* t.markSorted([p]);
  yield* sortRange(t, lo, p - 1);
  yield* sortRange(t, p + 1, hi);
}

/** Moves the values <= pivot to the left of it; returns the final index of the pivot. */
function* partition(t: SortTracer, lo: number, hi: number): Generator<SortStep, number, void> {
  let i = lo;
  for (let j = lo; j < hi; j++) {
    // a[j] <= pivot  <=>  !(a[j] > pivot)
    if (!(yield* t.greater(j, hi, hi))) {
      if (i !== j) {
        yield* t.swap(i, j, hi);
      }
      i++;
    }
  }
  if (i !== hi) {
    yield* t.swap(i, hi, i);
  }
  return i;
}
