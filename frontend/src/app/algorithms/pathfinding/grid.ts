/**
 * Immutable grid model. Cells are addressed by {row, col} or by their row-major index
 * (row * cols + col). `weights[i]` is the cost of ENTERING cell i (1 for a normal cell, 2-9 for the
 * weighted cells allowed by the back end); a wall cannot be entered at all.
 */
export interface Cell {
  row: number;
  col: number;
}

export interface Grid {
  rows: number;
  cols: number;
  walls: readonly boolean[];
  weights: readonly number[];
  start: Cell;
  end: Cell;
}

/** Back-end scenario format: one string per row ('.', '#', 'S', 'E', '2'-'9'). */
export interface GridData {
  cells: string[];
}

export const GRID_MIN = 2;
export const GRID_MAX = 50;

export function sameCell(a: Cell, b: Cell): boolean {
  return a.row === b.row && a.col === b.col;
}

export function indexOf(grid: Pick<Grid, 'cols'>, cell: Cell): number {
  return cell.row * grid.cols + cell.col;
}

export function cellOf(grid: Pick<Grid, 'cols'>, index: number): Cell {
  return { row: Math.floor(index / grid.cols), col: index % grid.cols };
}

export function inBounds(grid: Pick<Grid, 'rows' | 'cols'>, cell: Cell): boolean {
  return cell.row >= 0 && cell.row < grid.rows && cell.col >= 0 && cell.col < grid.cols;
}

/** Up, right, down, left (fixed order: deterministic exploration). */
export function neighbors4(grid: Pick<Grid, 'rows' | 'cols'>, cell: Cell): Cell[] {
  return [
    { row: cell.row - 1, col: cell.col },
    { row: cell.row, col: cell.col + 1 },
    { row: cell.row + 1, col: cell.col },
    { row: cell.row, col: cell.col - 1 },
  ].filter((c) => inBounds(grid, c));
}

function clampSize(value: number): number {
  return Math.min(GRID_MAX, Math.max(GRID_MIN, Math.round(value)));
}

/** Empty grid; start on the left, end on the right of the middle row. */
export function createGrid(rows: number, cols: number): Grid {
  const r = clampSize(rows);
  const c = clampSize(cols);
  const row = Math.floor(r / 2);
  const start = { row, col: Math.floor(c / 4) };
  let end = { row, col: c - 1 - Math.floor(c / 4) };
  if (sameCell(start, end)) {
    end = { row: (row + 1) % r, col: start.col };
  }
  return { rows: r, cols: c, walls: new Array<boolean>(r * c).fill(false), weights: new Array<number>(r * c).fill(1), start, end };
}

export function isWall(grid: Grid, cell: Cell): boolean {
  return grid.walls[indexOf(grid, cell)];
}

/** Sets or clears a wall; start and end can never become walls. */
export function setWall(grid: Grid, cell: Cell, wall: boolean): Grid {
  if (!inBounds(grid, cell) || sameCell(cell, grid.start) || sameCell(cell, grid.end) || isWall(grid, cell) === wall) {
    return grid;
  }
  const walls = [...grid.walls];
  walls[indexOf(grid, cell)] = wall;
  return { ...grid, walls };
}

/** Moves the start or the end to a free cell (not a wall, not the other endpoint). */
export function moveEndpoint(grid: Grid, which: 'start' | 'end', cell: Cell): Grid {
  const other = which === 'start' ? grid.end : grid.start;
  if (!inBounds(grid, cell) || sameCell(cell, other) || sameCell(cell, grid[which])) {
    return grid;
  }
  const index = indexOf(grid, cell);
  const walls = [...grid.walls];
  walls[index] = false;
  const weights = [...grid.weights];
  weights[index] = 1;
  return { ...grid, walls, weights, [which]: cell };
}

export function clearWalls(grid: Grid): Grid {
  return { ...grid, walls: grid.walls.map(() => false), weights: grid.weights.map(() => 1) };
}

/** Resizes the grid, keeping what fits and pulling start/end back inside. */
export function resizeGrid(grid: Grid, rows: number, cols: number): Grid {
  const resized = createGrid(rows, cols);
  const walls = [...resized.walls];
  const weights = [...resized.weights];
  for (let r = 0; r < Math.min(grid.rows, resized.rows); r++) {
    for (let c = 0; c < Math.min(grid.cols, resized.cols); c++) {
      walls[r * resized.cols + c] = grid.walls[r * grid.cols + c];
      weights[r * resized.cols + c] = grid.weights[r * grid.cols + c];
    }
  }
  const clamp = (cell: Cell): Cell => ({
    row: Math.min(cell.row, resized.rows - 1),
    col: Math.min(cell.col, resized.cols - 1),
  });
  let start = clamp(grid.start);
  let end = clamp(grid.end);
  if (sameCell(start, end)) {
    start = resized.start;
    end = resized.end;
  }
  // the endpoints are never walls nor weighted
  for (const cell of [start, end]) {
    walls[indexOf(resized, cell)] = false;
    weights[indexOf(resized, cell)] = 1;
  }
  return { ...resized, walls, weights, start, end };
}

/** Random walls with the given density, never on start/end. */
export function randomWalls(grid: Grid, density: number, random: () => number = Math.random): Grid {
  const walls = grid.walls.map((_, i) => {
    const cell = cellOf(grid, i);
    return !sameCell(cell, grid.start) && !sameCell(cell, grid.end) && random() < density;
  });
  return { ...grid, walls };
}

export function toGridData(grid: Grid): GridData {
  const cells: string[] = [];
  for (let r = 0; r < grid.rows; r++) {
    let line = '';
    for (let c = 0; c < grid.cols; c++) {
      const i = r * grid.cols + c;
      if (sameCell({ row: r, col: c }, grid.start)) line += 'S';
      else if (sameCell({ row: r, col: c }, grid.end)) line += 'E';
      else if (grid.walls[i]) line += '#';
      else if (grid.weights[i] > 1) line += String(grid.weights[i]);
      else line += '.';
    }
    cells.push(line);
  }
  return { cells };
}

/** Parses the back-end format; throws an Error describing the first problem found. */
export function fromGridData(data: GridData): Grid {
  const rows = data.cells.length;
  const cols = rows > 0 ? data.cells[0].length : 0;
  if (rows < GRID_MIN || rows > GRID_MAX || cols < GRID_MIN || cols > GRID_MAX) {
    throw new Error(`Grid size must be between ${GRID_MIN}x${GRID_MIN} and ${GRID_MAX}x${GRID_MAX}`);
  }
  const walls: boolean[] = [];
  const weights: number[] = [];
  let start: Cell | null = null;
  let end: Cell | null = null;
  data.cells.forEach((line, row) => {
    if (line.length !== cols) {
      throw new Error('All grid rows must have the same length');
    }
    [...line].forEach((ch, col) => {
      walls.push(ch === '#');
      weights.push(/[2-9]/.test(ch) ? Number(ch) : 1);
      if (ch === 'S') {
        if (start) throw new Error('The grid must contain exactly one start');
        start = { row, col };
      } else if (ch === 'E') {
        if (end) throw new Error('The grid must contain exactly one end');
        end = { row, col };
      } else if (!/[.#2-9]/.test(ch)) {
        throw new Error(`Unexpected grid character '${ch}'`);
      }
    });
  });
  if (!start || !end) {
    throw new Error('The grid must contain exactly one start and one end');
  }
  return { rows, cols, walls, weights, start, end };
}
