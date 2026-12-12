import { SortMetrics, SortResult, SortStep } from './sort.types';

type Op = Generator<SortStep, void, void>;
type Test = Generator<SortStep, boolean, void>;

/**
 * Working array + instrumentation shared by every sorting algorithm: each primitive operation yields
 * its step and updates the metrics, so the metrics cannot drift from what is animated.
 * Algorithms call them with `yield*`, which also forwards the boolean result of a comparison:
 * `if (yield* t.greater(i, j)) { ... }`.
 */
export class SortTracer {
  readonly array: number[];
  private comparisons = 0;
  private swaps = 0;
  private readonly sorted: boolean[];

  constructor(input: readonly number[]) {
    this.array = [...input];
    this.sorted = new Array<boolean>(input.length).fill(false);
  }

  get length(): number {
    return this.array.length;
  }

  /** a[i] > a[j] */
  *greater(i: number, j: number, pivot?: number): Test {
    this.comparisons++;
    yield this.step('compare', [i, j], { pivot });
    return this.array[i] > this.array[j];
  }

  /** a[i] < a[j] */
  *less(i: number, j: number): Test {
    this.comparisons++;
    yield this.step('compare', [i, j]);
    return this.array[i] < this.array[j];
  }

  /** x <= y for values read elsewhere (merge buffer); `indices` are only highlighted. */
  *lessOrEqualValues(x: number, y: number, indices: readonly number[]): Test {
    this.comparisons++;
    yield this.step('compare', indices);
    return x <= y;
  }

  *swap(i: number, j: number, pivot?: number): Op {
    const a = this.array;
    [a[i], a[j]] = [a[j], a[i]];
    this.swaps++;
    yield this.step('swap', [i, j], { pivot });
  }

  *overwrite(index: number, value: number): Op {
    const previous = this.array[index];
    this.array[index] = value;
    this.swaps++;
    yield this.step('overwrite', [index], { values: [value], previous: [previous] });
  }

  /** Marks the given indices as final; already marked ones are ignored (each index is marked once). */
  *markSorted(indices: readonly number[]): Op {
    const fresh = indices.filter((i) => !this.sorted[i]);
    if (fresh.length === 0) {
      return;
    }
    fresh.forEach((i) => (this.sorted[i] = true));
    yield this.step('markSorted', fresh);
  }

  /** Marks every index not marked yet (end of the algorithm). */
  *markRemaining(): Op {
    yield* this.markSorted(this.array.map((_, i) => i));
  }

  result(): SortResult {
    return { array: [...this.array], metrics: this.metrics() };
  }

  metrics(): SortMetrics {
    return { comparisons: this.comparisons, swaps: this.swaps };
  }

  private step(
    type: SortStep['type'],
    indices: readonly number[],
    extra: Pick<SortStep, 'values' | 'previous' | 'pivot'> = {},
  ): SortStep {
    const step: SortStep = { type, indices, array: this.array, comparisons: this.comparisons, swaps: this.swaps };
    if (extra.values) step.values = extra.values;
    if (extra.previous) step.previous = extra.previous;
    if (extra.pivot !== undefined) step.pivot = extra.pivot;
    return step;
  }
}

