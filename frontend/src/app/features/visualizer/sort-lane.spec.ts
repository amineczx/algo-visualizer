import { SortLane } from './sort-lane';

describe('SortLane', () => {
  it('reports a run once per completed recording, and again after a restart', () => {
    const lane = new SortLane('INSERTION_SORT', [5, 4, 3, 2, 1]);
    expect(lane.takeRunToReport()).toBeNull();

    lane.finish();
    const run = lane.takeRunToReport();
    expect(run).toEqual({ algorithmCode: 'INSERTION_SORT', inputSize: 5, comparisons: 10, swaps: 10, durationMs: 0 });
    expect(lane.takeRunToReport()).toBeNull();

    lane.back(3);
    lane.forward(3);
    expect(lane.takeRunToReport()).toBeNull();

    lane.restart();
    expect(lane.frame().position).toBe(0);
    lane.finish();
    expect(lane.takeRunToReport()).not.toBeNull();
  });

  it('reloads with another algorithm on the same array', () => {
    const lane = new SortLane('BUBBLE_SORT', [3, 1, 2, 5, 4]);
    lane.load([3, 1, 2, 5, 4], 'MERGE_SORT');
    expect(lane.code()).toBe('MERGE_SORT');
    lane.finish();
    expect(lane.frame()).toMatchObject({ array: [1, 2, 3, 4, 5], done: true });
  });
});
