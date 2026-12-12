import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, signal, viewChild } from '@angular/core';
import { Cell, Grid, GridFrame, indexOf, isWall, moveEndpoint, sameCell, setWall } from '../../algorithms';

type Drag = { kind: 'start' | 'end' } | { kind: 'paint'; wall: boolean };

/**
 * Editable grid. Mouse / touch: press on a cell to draw walls (or to erase them when the first cell
 * is a wall), drag the start or the end to move it. Keyboard: arrows move a cursor, Space toggles a
 * wall, S and E place the start and the end. Every edit emits a new immutable Grid.
 */
@Component({
  selector: 'app-grid-board',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './grid-board.component.html',
  styleUrl: './grid-board.component.scss',
  host: { '[style.--cols]': 'grid().cols' },
})
export class GridBoardComponent {
  readonly grid = input.required<Grid>();
  readonly frame = input<GridFrame | null>(null);
  readonly editable = input(true);
  readonly gridChange = output<Grid>();

  private readonly cellsRef = viewChild.required<ElementRef<HTMLElement>>('cells');
  protected readonly cursor = signal<Cell>({ row: 0, col: 0 });
  protected readonly focused = signal(false);

  private drag: Drag | null = null;
  private lastCell: Cell | null = null;

  protected readonly states = computed(() => {
    const grid = this.grid();
    const frame = this.frame();
    const current = frame?.current ? indexOf(grid, frame.current) : -1;
    const start = indexOf(grid, grid.start);
    const end = indexOf(grid, grid.end);
    return grid.walls.map((wall, i) => {
      if (i === start) return 'cell start';
      if (i === end) return frame?.path[i] ? 'cell end reached' : 'cell end';
      if (wall) return 'cell wall';
      let state = 'cell';
      if (frame?.path[i]) state += ' path';
      else if (frame?.visited[i]) state += i === current ? ' visited current' : ' visited';
      if (grid.weights[i] > 1) state += ' weight';
      return state;
    });
  });

  protected readonly cursorIndex = computed(() => indexOf(this.grid(), this.cursor()));

  protected readonly label = computed(() => {
    const g = this.grid();
    return `Grille de ${g.rows} lignes sur ${g.cols} colonnes. Départ ligne ${g.start.row + 1}, colonne ${g.start.col + 1}. `
      + `Arrivée ligne ${g.end.row + 1}, colonne ${g.end.col + 1}. Flèches pour se déplacer, Espace pour un mur, S et E pour placer le départ et l'arrivée.`;
  });

  protected weightOf(index: number): number {
    return this.grid().weights[index];
  }

  // ------------------------------------------------------------------ pointer

  protected onPointerDown(event: PointerEvent): void {
    if (!this.editable() || event.button > 0) return;
    const cell = this.cellAt(event);
    if (!cell) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    const grid = this.grid();
    if (sameCell(cell, grid.start)) this.drag = { kind: 'start' };
    else if (sameCell(cell, grid.end)) this.drag = { kind: 'end' };
    else this.drag = { kind: 'paint', wall: !isWall(grid, cell) };
    this.lastCell = null;
    this.applyDrag(cell);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.drag) return;
    const cell = this.cellAt(event);
    if (cell) this.applyDrag(cell);
  }

  protected onPointerUp(): void {
    this.drag = null;
    this.lastCell = null;
  }

  private applyDrag(cell: Cell): void {
    if (!this.drag || (this.lastCell && sameCell(this.lastCell, cell))) return;
    this.lastCell = cell;
    const grid = this.grid();
    const next = this.drag.kind === 'paint' ? setWall(grid, cell, this.drag.wall) : moveEndpoint(grid, this.drag.kind, cell);
    if (next !== grid) this.gridChange.emit(next);
  }

  /** Cell under the pointer, computed from the geometry (works while the pointer is captured). */
  private cellAt(event: PointerEvent): Cell | null {
    const rect = this.cellsRef().nativeElement.getBoundingClientRect();
    const grid = this.grid();
    if (rect.width === 0 || rect.height === 0) return null;
    const col = Math.floor(((event.clientX - rect.left) / rect.width) * grid.cols);
    const row = Math.floor(((event.clientY - rect.top) / rect.height) * grid.rows);
    if (row < 0 || col < 0 || row >= grid.rows || col >= grid.cols) return null;
    return { row, col };
  }

  // ------------------------------------------------------------------ keyboard

  protected onKeydown(event: KeyboardEvent): void {
    const grid = this.grid();
    const { row, col } = this.cursor();
    const moves: Record<string, Cell> = {
      ArrowUp: { row: Math.max(0, row - 1), col },
      ArrowDown: { row: Math.min(grid.rows - 1, row + 1), col },
      ArrowLeft: { row, col: Math.max(0, col - 1) },
      ArrowRight: { row, col: Math.min(grid.cols - 1, col + 1) },
    };
    if (moves[event.key]) {
      event.preventDefault();
      this.cursor.set(moves[event.key]);
      return;
    }
    if (!this.editable()) return;
    const cell = this.cursor();
    let next: Grid | null = null;
    if (event.key === ' ' || event.key === 'Enter') next = setWall(grid, cell, !isWall(grid, cell));
    else if (event.key.toLowerCase() === 's') next = moveEndpoint(grid, 'start', cell);
    else if (event.key.toLowerCase() === 'e') next = moveEndpoint(grid, 'end', cell);
    if (next) {
      event.preventDefault();
      event.stopPropagation();
      if (next !== grid) this.gridChange.emit(next);
    }
  }

  protected onFocus(): void {
    this.focused.set(true);
    // keep the cursor inside the grid after a resize
    const grid = this.grid();
    const c = this.cursor();
    this.cursor.set({ row: Math.min(c.row, grid.rows - 1), col: Math.min(c.col, grid.cols - 1) });
  }
}
