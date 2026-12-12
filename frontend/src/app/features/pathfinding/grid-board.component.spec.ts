import { TestBed } from '@angular/core/testing';
import { Grid, createGrid, indexOf } from '../../algorithms';
import { GridBoardComponent } from './grid-board.component';

function setup(grid: Grid) {
  const fixture = TestBed.createComponent(GridBoardComponent);
  fixture.componentRef.setInput('grid', grid);
  const emitted: Grid[] = [];
  fixture.componentInstance.gridChange.subscribe((g) => {
    emitted.push(g);
    fixture.componentRef.setInput('grid', g);
  });
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const board = el.querySelector('.board') as HTMLElement;
  // 10 px per cell, the board at the top-left corner of the viewport
  (el.querySelector('.cells') as HTMLElement).getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: grid.cols * 10, height: grid.rows * 10 }) as DOMRect;
  const pointer = (type: string, row: number, col: number) =>
    board.dispatchEvent(new PointerEvent(type, { clientX: col * 10 + 5, clientY: row * 10 + 5, bubbles: true, button: 0 }));
  return { fixture, el, board, emitted, pointer };
}

describe('GridBoardComponent', () => {
  it('renders one cell per square with start and end', () => {
    const { el } = setup(createGrid(4, 6));
    expect(el.querySelectorAll('.cell').length).toBe(24);
    expect(el.querySelectorAll('.cell.start').length).toBe(1);
    expect(el.querySelectorAll('.cell.end').length).toBe(1);
  });

  it('draws walls while dragging, then erases them when the stroke starts on a wall', () => {
    const { emitted, pointer, fixture } = setup(createGrid(5, 5));
    pointer('pointerdown', 0, 0);
    pointer('pointermove', 0, 1);
    pointer('pointermove', 0, 1);
    pointer('pointermove', 0, 2);
    pointer('pointerup', 0, 2);
    let grid = emitted[emitted.length - 1];
    expect([0, 1, 2].map((c) => grid.walls[indexOf(grid, { row: 0, col: c })])).toEqual([true, true, true]);
    expect(emitted.length).toBe(3);

    pointer('pointerdown', 0, 1);
    pointer('pointerup', 0, 1);
    grid = emitted[emitted.length - 1];
    expect(grid.walls[indexOf(grid, { row: 0, col: 1 })]).toBe(false);
    fixture.detectChanges();
  });

  it('moves the start by dragging it', () => {
    const grid = createGrid(5, 5);
    const { emitted, pointer } = setup(grid);
    pointer('pointerdown', grid.start.row, grid.start.col);
    pointer('pointermove', 0, 0);
    pointer('pointerup', 0, 0);
    expect(emitted[emitted.length - 1].start).toEqual({ row: 0, col: 0 });
  });

  it('does not edit while not editable', () => {
    const { fixture, emitted, pointer } = setup(createGrid(5, 5));
    fixture.componentRef.setInput('editable', false);
    pointer('pointerdown', 0, 0);
    expect(emitted).toEqual([]);
  });

  it('can be edited with the keyboard', () => {
    const { board, emitted } = setup(createGrid(5, 5));
    board.dispatchEvent(new FocusEvent('focus'));
    const key = (k: string) => board.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    key('ArrowRight');
    key(' ');
    expect(emitted[0].walls[indexOf(emitted[0], { row: 0, col: 1 })]).toBe(true);
    key('ArrowDown');
    key('e');
    expect(emitted[emitted.length - 1].end).toEqual({ row: 1, col: 1 });
  });
});
