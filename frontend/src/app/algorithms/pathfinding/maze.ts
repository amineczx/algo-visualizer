import { Random } from '../random';
import { Grid, createGrid, indexOf } from './grid';

/**
 * Perfect maze by randomised depth-first search: rooms sit on odd coordinates, walls in between are
 * carved as the walk goes. Every room is reachable, so a path always exists between the start
 * (top-left room) and the end (bottom-right room). Needs room for two rooms (3x5 or 5x3); smaller grids are returned empty.
 */
export function generateMaze(rows: number, cols: number, random: Random = Math.random): Grid {
  const base = createGrid(rows, cols);
  const walls = base.walls.map(() => true);
  const free = (r: number, c: number) => (walls[r * base.cols + c] = false);
  const lastRoom = (n: number) => (n % 2 === 0 ? n - 1 : n - 2);
  const maxRow = lastRoom(base.rows);
  const maxCol = lastRoom(base.cols);
  if (maxRow < 1 || maxCol < 1 || (maxRow === 1 && maxCol === 1)) {
    return base;
  }

  const visited = new Set<number>();
  const stack: [number, number][] = [[1, 1]];
  visited.add(indexOf(base, { row: 1, col: 1 }));
  free(1, 1);
  while (stack.length > 0) {
    const [r, c] = stack[stack.length - 1];
    const options = (
      [
        [r - 2, c],
        [r, c + 2],
        [r + 2, c],
        [r, c - 2],
      ] as [number, number][]
    ).filter(([nr, nc]) => nr >= 1 && nr <= maxRow && nc >= 1 && nc <= maxCol && !visited.has(nr * base.cols + nc));
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const [nr, nc] = options[Math.floor(random() * options.length)];
    free((r + nr) / 2, (c + nc) / 2);
    free(nr, nc);
    visited.add(nr * base.cols + nc);
    stack.push([nr, nc]);
  }

  return { ...base, walls, start: { row: 1, col: 1 }, end: { row: maxRow, col: maxCol } };
}
