import { randomArray, seededRandom } from '../random';
import { SortPlayback } from '../playback/sort-playback';
import {
  SORTING_ALGORITHMS,
  SortFunction,
  SortStep,
  bubbleSort,
  insertionSort,
  mergeSort,
  quickSort,
  recordSort,
  selectionSort,
} from './index';

const numeric = (a: number, b: number) => a - b;
const algorithms = Object.entries(SORTING_ALGORITHMS) as [string, SortFunction][];

function run(sort: SortFunction, input: number[]): { steps: SortStep[]; result: ReturnType<typeof recordSort>['result'] } {
  const generator = sort(input);
  const steps: SortStep[] = [];
  for (;;) {
    const next = generator.next();
    if (next.done) return { steps, result: next.value };
    // the array is a live view: keep a copy for the assertions
    steps.push({ ...next.value, array: [...next.value.array] });
  }
}

describe.each(algorithms)('%s', (_name, sort) => {
  it('sorts random arrays of every size up to 200', () => {
    const random = seededRandom(42);
    for (const size of [2, 3, 5, 10, 37, 100, 200]) {
      const input = randomArray(size, random);
      expect(recordSort(sort, input).result.array).toEqual([...input].sort(numeric));
    }
  });

  it('handles an empty array', () => {
    const { steps, result } = run(sort, []);
    expect(steps).toEqual([]);
    expect(result).toEqual({ array: [], metrics: { comparisons: 0, swaps: 0 } });
  });

  it('handles a single element', () => {
    const { steps, result } = run(sort, [7]);
    expect(result).toEqual({ array: [7], metrics: { comparisons: 0, swaps: 0 } });
    expect(steps.map((s) => s.type)).toEqual(['markSorted']);
  });

  it('handles equal values', () => {
    const input = [5, 5, 5, 5, 5, 5];
    expect(recordSort(sort, input).result.array).toEqual(input);
    const mixed = [3, 1, 3, 2, 1, 3, 2];
    expect(recordSort(sort, mixed).result.array).toEqual([1, 1, 2, 2, 3, 3, 3]);
  });

  it('does not modify its input', () => {
    const input = [4, 2, 9, 1, 5];
    recordSort(sort, input);
    expect(input).toEqual([4, 2, 9, 1, 5]);
  });

  it('marks every index as sorted exactly once', () => {
    const input = randomArray(60, seededRandom(7));
    const marked = recordSort(sort, input)
      .steps.filter((s) => s.type === 'markSorted')
      .flatMap((s) => s.indices);
    expect([...marked].sort(numeric)).toEqual(input.map((_, i) => i));
  });

  it('reports cumulative metrics that end on the result metrics', () => {
    const { steps, result } = recordSort(sort, randomArray(50, seededRandom(3)));
    for (let k = 1; k < steps.length; k++) {
      expect(steps[k].comparisons).toBeGreaterThanOrEqual(steps[k - 1].comparisons);
      expect(steps[k].swaps).toBeGreaterThanOrEqual(steps[k - 1].swaps);
    }
    const last = steps[steps.length - 1];
    expect({ comparisons: last.comparisons, swaps: last.swaps }).toEqual(result.metrics);
    expect(steps.filter((s) => s.type === 'compare').length).toBe(result.metrics.comparisons);
    expect(steps.filter((s) => s.type === 'swap' || s.type === 'overwrite').length).toBe(result.metrics.swaps);
  });

  it('exposes in each step the state that the playback rebuilds', () => {
    const input = randomArray(25, seededRandom(11));
    const { steps } = run(sort, input);
    const playback = new SortPlayback(recordSort(sort, input));
    steps.forEach((step) => {
      playback.forward();
      expect(playback.frame().array).toEqual(step.array);
    });
  });

  it('stays within the limits checked by the back end (comparisons and swaps <= n²)', () => {
    const random = seededRandom(5);
    for (const n of [5, 50, 200]) {
      const inputs = [randomArray(n, random), Array.from({ length: n }, (_, i) => i + 1), Array.from({ length: n }, (_, i) => n - i)];
      for (const input of inputs) {
        const { metrics } = recordSort(sort, input).result;
        expect(metrics.comparisons).toBeLessThanOrEqual(n * n);
        expect(metrics.swaps).toBeLessThanOrEqual(n * n);
      }
    }
  });
});

describe('metrics on known cases', () => {
  const sorted5 = [1, 2, 3, 4, 5];
  const reversed5 = [5, 4, 3, 2, 1];

  it('bubble sort: n-1 comparisons on a sorted array, n(n-1)/2 comparisons and swaps on a reversed one', () => {
    expect(recordSort(bubbleSort, sorted5).result.metrics).toEqual({ comparisons: 4, swaps: 0 });
    expect(recordSort(bubbleSort, reversed5).result.metrics).toEqual({ comparisons: 10, swaps: 10 });
  });

  it('bubble sort: first pass on [5, 1, 4, 2, 8] gives [1, 4, 2, 5, 8]', () => {
    const { steps } = run(bubbleSort, [5, 1, 4, 2, 8]);
    const firstMark = steps.find((s) => s.type === 'markSorted');
    expect(firstMark?.array).toEqual([1, 4, 2, 5, 8]);
    expect(firstMark?.indices).toEqual([4]);
  });

  it('selection sort: always n(n-1)/2 comparisons, at most n-1 swaps', () => {
    expect(recordSort(selectionSort, [1, 2, 3, 4, 5, 6]).result.metrics).toEqual({ comparisons: 15, swaps: 0 });
    expect(recordSort(selectionSort, [29, 10, 14, 37, 13]).result.metrics).toEqual({ comparisons: 10, swaps: 3 });
  });

  it('insertion sort: n-1 comparisons on a sorted array, n(n-1)/2 on a reversed one', () => {
    expect(recordSort(insertionSort, sorted5).result.metrics).toEqual({ comparisons: 4, swaps: 0 });
    expect(recordSort(insertionSort, reversed5).result.metrics).toEqual({ comparisons: 10, swaps: 10 });
  });

  it('merge sort: [38, 27, 43, 3] takes 5 comparisons and 8 writes', () => {
    expect(recordSort(mergeSort, [2, 1]).result.metrics).toEqual({ comparisons: 1, swaps: 2 });
    expect(recordSort(mergeSort, [38, 27, 43, 3]).result.metrics).toEqual({ comparisons: 5, swaps: 8 });
  });

  it('quick sort: the first Lomuto partition of [7, 2, 1, 6, 8, 5, 3, 4] places the pivot 4 at index 3', () => {
    const { steps } = run(quickSort, [7, 2, 1, 6, 8, 5, 3, 4]);
    const firstMark = steps.findIndex((s) => s.type === 'markSorted');
    expect(steps[firstMark].array).toEqual([2, 1, 3, 4, 8, 5, 7, 6]);
    expect(steps[firstMark].indices).toEqual([3]);
    expect(steps[firstMark]).toMatchObject({ comparisons: 7, swaps: 4 });
  });

  it('quick sort: O(n²) comparisons and no swap on an already sorted array', () => {
    expect(recordSort(quickSort, sorted5).result.metrics).toEqual({ comparisons: 10, swaps: 0 });
  });
});
