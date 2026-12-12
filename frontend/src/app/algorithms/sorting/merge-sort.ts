import { SortTracer } from './sort-tracer';
import { SortGenerator, SortStep } from './sort.types';

/**
 * Top-down merge sort. The merge reads from a copy of the range and writes back into the array
 * (`overwrite` steps, counted as writes). O(n log n) in every case, O(n) extra memory. Stable: on
 * equal values the left element is taken first.
 */
export function* mergeSort(input: readonly number[]): SortGenerator {
  const t = new SortTracer(input);
  yield* sortRange(t, 0, t.length - 1);
  yield* t.markRemaining();
  return t.result();
}

function* sortRange(t: SortTracer, lo: number, hi: number): Generator<SortStep, void, void> {
  if (lo >= hi) {
    return;
  }
  const mid = Math.floor((lo + hi) / 2);
  yield* sortRange(t, lo, mid);
  yield* sortRange(t, mid + 1, hi);
  yield* merge(t, lo, mid, hi);
}

function* merge(t: SortTracer, lo: number, mid: number, hi: number): Generator<SortStep, void, void> {
  const buffer = t.array.slice(lo, hi + 1);
  const at = (index: number) => buffer[index - lo];
  let i = lo;
  let j = mid + 1;
  let k = lo;
  while (i <= mid && j <= hi) {
    if (yield* t.lessOrEqualValues(at(i), at(j), [i, j])) {
      yield* t.overwrite(k++, at(i++));
    } else {
      yield* t.overwrite(k++, at(j++));
    }
  }
  while (i <= mid) {
    yield* t.overwrite(k++, at(i++));
  }
  while (j <= hi) {
    yield* t.overwrite(k++, at(j++));
  }
}
