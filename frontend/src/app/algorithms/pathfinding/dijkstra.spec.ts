import { GridPlayback } from '../playback/grid-playback';
import { seededRandom } from '../random';
import { dijkstra, recordDijkstra } from './dijkstra';
import { Cell, Grid, cellOf, createGrid, fromGridData, indexOf, neighbors4, randomWalls, sameCell } from './grid';

const grid = (...cells: string[]): Grid => fromGridData({ cells });

/** Reference: breadth-first search gives the shortest number of moves on an unweighted grid. */
function bfsMoves(g: Grid): number | null {
  const dist = new Array<number>(g.rows * g.cols).fill(-1);
  const queue: Cell[] = [g.start];
  dist[indexOf(g, g.start)] = 0;
  while (queue.length) {
    const cell = queue.shift() as Cell;
    if (sameCell(cell, g.end)) return dist[indexOf(g, cell)];
    for (const n of neighbors4(g, cell)) {
      const i = indexOf(g, n);
      if (!g.walls[i] && dist[i] === -1) {
        dist[i] = dist[indexOf(g, cell)] + 1;
        queue.push(n);
      }
    }
  }
  return null;
}

describe('dijkstra', () => {
  it('finds the 2-move path on a 2x2 grid', () => {
    const { result, steps } = recordDijkstra(grid('S.', '.E'));
    expect(result.found).toBe(true);
    expect(result.pathLength).toBe(2);
    expect(result.distance).toBe(2);
    expect(result.path[0]).toEqual({ row: 0, col: 0 });
    expect(result.path[2]).toEqual({ row: 1, col: 1 });
    expect(steps.filter((s) => s.type === 'path').map((s) => s.pathIndex)).toEqual([0, 1, 2]);
  });

  it('goes around walls', () => {
    const { result } = recordDijkstra(grid('S#.', '.#.', '..E'));
    expect(result.pathLength).toBe(4);
    expect(result.path.every((c) => !(c.col === 1 && c.row < 2))).toBe(true);
  });

  it('reports clearly when no path exists', () => {
    const { result, steps } = recordDijkstra(grid('S#.', '##.', '..E'));
    expect(result).toEqual({ found: false, path: [], pathLength: null, distance: null, comparisons: 0, visitedNodes: 1 });
    expect(steps.map((s) => s.type)).toEqual(['visit']);
  });

  it('avoids expensive weighted cells', () => {
    const { result } = recordDijkstra(grid('S9E', '...'));
    expect(result.distance).toBe(4);
    expect(result.pathLength).toBe(4);
  });

  it('visits the start first, the end last, each cell at most once', () => {
    const g = randomWalls(createGrid(20, 30), 0.25, seededRandom(1));
    const { steps, result } = recordDijkstra(g);
    const visits = steps.filter((s) => s.type === 'visit');
    expect(visits[0].cells[0]).toEqual(g.start);
    if (result.found) {
      expect(visits[visits.length - 1].cells[0]).toEqual(g.end);
    }
    const indices = visits.map((s) => indexOf(g, s.cells[0]));
    expect(new Set(indices).size).toBe(indices.length);
    expect(visits.length).toBe(result.visitedNodes);
    expect(indices.every((i) => !g.walls[i])).toBe(true);
  });

  it('visits cells in non-decreasing distance order', () => {
    const { steps } = recordDijkstra(randomWalls(createGrid(15, 15), 0.2, seededRandom(9)));
    const distances = steps.filter((s) => s.type === 'visit').map((s) => s.distance as number);
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
  });

  it('finds a shortest path on random grids (checked against BFS)', () => {
    const random = seededRandom(2024);
    for (let k = 0; k < 30; k++) {
      const g = randomWalls(createGrid(12 + k, 20), 0.3, random);
      const { result } = recordDijkstra(g);
      expect(result.pathLength).toBe(bfsMoves(g));
      if (result.found) {
        // consecutive path cells are neighbours and none is a wall
        for (let i = 1; i < result.path.length; i++) {
          const [a, b] = [result.path[i - 1], result.path[i]];
          expect(Math.abs(a.row - b.row) + Math.abs(a.col - b.col)).toBe(1);
          expect(g.walls[indexOf(g, b)]).toBe(false);
        }
      }
    }
  });

  it('stays within the limits checked by the back end', () => {
    const g = createGrid(50, 50);
    const { result } = recordDijkstra(g);
    const n = g.rows * g.cols;
    expect(result.visitedNodes).toBeLessThanOrEqual(n);
    expect(result.comparisons).toBeLessThanOrEqual(4 * n);
    expect(result.pathLength).toBeLessThanOrEqual(n);
  });

  it('exposes a live view of the visited cells', () => {
    const g = grid('S..', '...', '..E');
    const generator = dijkstra(g);
    const first = generator.next();
    expect(first.done).toBe(false);
    if (!first.done) {
      expect(first.value.visited.filter(Boolean).length).toBe(1);
      expect(first.value.visited[indexOf(g, g.start)]).toBe(true);
    }
  });

  it('can be replayed forwards and backwards', () => {
    const recording = recordDijkstra(grid('S..#', '.#..', '...E'));
    const playback = new GridPlayback(recording);
    playback.finish();
    const final = playback.frame();
    expect(final.metrics).toEqual({
      comparisons: recording.result.comparisons,
      visitedNodes: recording.result.visitedNodes,
      pathLength: recording.result.pathLength,
    });
    expect(final.path.filter(Boolean).length).toBe(recording.result.path.length);
    expect(recording.result.path.every((c) => final.path[indexOf(recording.grid, c)])).toBe(true);

    playback.back(2);
    expect(playback.frame().path.filter(Boolean).length).toBe(recording.result.path.length - 2);
    playback.reset();
    expect(playback.frame().visited.some(Boolean)).toBe(false);
    expect(playback.frame().current).toBeNull();
    expect(cellOf(recording.grid, 5)).toEqual({ row: 1, col: 1 });
  });
});
