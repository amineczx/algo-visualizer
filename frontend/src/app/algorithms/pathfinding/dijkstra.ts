import { Cell, Grid, cellOf, indexOf, neighbors4 } from './grid';
import { PriorityQueue } from './priority-queue';

/**
 * Step produced by Dijkstra:
 * - `visit`: the cell in `cells` is extracted from the priority queue, its distance is final
 * - `path` : the cell in `cells` belongs to the shortest path (emitted from start to end)
 *
 * `visited` is a read-only live view of the visited flags (row-major) after the step.
 */
export type GridStepType = 'visit' | 'path';

export interface PathMetrics {
  /** Edge relaxations: one per (visited cell, enterable neighbour) pair. */
  comparisons: number;
  visitedNodes: number;
}

export interface GridStep extends PathMetrics {
  type: GridStepType;
  cells: readonly Cell[];
  /** Distance of the visited cell from the start (sum of the entered cells' weights). */
  distance?: number;
  /** For `path` steps: position of the cell in the path (0 = start). */
  pathIndex?: number;
  visited: readonly boolean[];
}

export interface DijkstraResult extends PathMetrics {
  found: boolean;
  /** Cells from start to end; empty when no path exists. */
  path: Cell[];
  /** Number of moves of the path (path.length - 1), null when no path exists. */
  pathLength: number | null;
  /** Total cost of the path, null when no path exists. */
  distance: number | null;
}

export type DijkstraGenerator = Generator<GridStep, DijkstraResult, void>;

/** Dijkstra on a 4-neighbour grid. Stops as soon as the end cell is extracted. */
export function* dijkstra(grid: Grid): DijkstraGenerator {
  const size = grid.rows * grid.cols;
  const dist = new Array<number>(size).fill(Infinity);
  const previous = new Array<number>(size).fill(-1);
  const visited = new Array<boolean>(size).fill(false);
  const startIndex = indexOf(grid, grid.start);
  const endIndex = indexOf(grid, grid.end);
  const queue = new PriorityQueue<number>();
  let comparisons = 0;
  let visitedNodes = 0;

  dist[startIndex] = 0;
  queue.push(startIndex, 0);

  while (!queue.isEmpty()) {
    const { item: current, priority } = queue.pop() as { item: number; priority: number };
    if (visited[current] || priority > dist[current]) {
      continue; // stale entry: a shorter distance was found after it was queued
    }
    visited[current] = true;
    visitedNodes++;
    const cell = cellOf(grid, current);
    yield { type: 'visit', cells: [cell], distance: dist[current], comparisons, visitedNodes, visited };
    if (current === endIndex) {
      break;
    }
    for (const next of neighbors4(grid, cell)) {
      const index = indexOf(grid, next);
      if (visited[index] || grid.walls[index]) {
        continue;
      }
      comparisons++;
      const candidate = dist[current] + grid.weights[index];
      if (candidate < dist[index]) {
        dist[index] = candidate;
        previous[index] = current;
        queue.push(index, candidate);
      }
    }
  }

  if (!visited[endIndex]) {
    return { found: false, path: [], pathLength: null, distance: null, comparisons, visitedNodes };
  }

  const path: Cell[] = [];
  for (let i = endIndex; i !== -1; i = previous[i]) {
    path.unshift(cellOf(grid, i));
  }
  for (let k = 0; k < path.length; k++) {
    yield { type: 'path', cells: [path[k]], pathIndex: k, comparisons, visitedNodes, visited };
  }
  return { found: true, path, pathLength: path.length - 1, distance: dist[endIndex], comparisons, visitedNodes };
}

export type RecordedGridStep = Omit<GridStep, 'visited'>;

export interface PathRecording {
  grid: Grid;
  steps: readonly RecordedGridStep[];
  result: DijkstraResult;
}

export function recordDijkstra(grid: Grid): PathRecording {
  const generator = dijkstra(grid);
  const steps: RecordedGridStep[] = [];
  for (;;) {
    const next = generator.next();
    if (next.done) {
      return { grid, steps, result: next.value };
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { visited: _visited, ...compact } = next.value;
    steps.push(compact);
  }
}
