import { fromGridData } from '../../algorithms';
import { PathRunner } from './path-runner';

describe('PathRunner', () => {
  it('reports a found path with its length', () => {
    const runner = new PathRunner();
    runner.prepare(fromGridData({ cells: ['S..', '.#.', '..E'] }));
    runner.finish();
    expect(runner.found()).toBe(true);
    expect(runner.takeRunToReport()).toMatchObject({ algorithmCode: 'DIJKSTRA', inputSize: 9, pathLength: 4 });
    expect(runner.takeRunToReport()).toBeNull();
  });

  it('reports an unreachable end without path length', () => {
    const runner = new PathRunner();
    runner.prepare(fromGridData({ cells: ['S#.', '##.', '..E'] }));
    runner.finish();
    expect(runner.found()).toBe(false);
    const run = runner.takeRunToReport();
    expect(run).toMatchObject({ visitedNodes: 1, comparisons: 0 });
    expect(run && 'pathLength' in run).toBe(false);
  });

  it('forgets the animation when the grid is edited', () => {
    const runner = new PathRunner();
    runner.prepare(fromGridData({ cells: ['S.', '.E'] }));
    runner.forward(2);
    runner.clear();
    expect(runner.frame()).toBeNull();
    expect(runner.atStart).toBe(true);
  });
});
