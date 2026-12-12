import { clearWalls, createGrid, fromGridData, moveEndpoint, resizeGrid, setWall, toGridData } from './grid';

describe('grid', () => {
  it('creates a grid within the 2..50 limits with distinct start and end', () => {
    expect(createGrid(1, 80)).toMatchObject({ rows: 2, cols: 50 });
    const g = createGrid(2, 2);
    expect(g.start).not.toEqual(g.end);
  });

  it('round-trips the back-end format', () => {
    const data = { cells: ['S..#', '.#2.', '...E'] };
    const g = fromGridData(data);
    expect(g).toMatchObject({ rows: 3, cols: 4, start: { row: 0, col: 0 }, end: { row: 2, col: 3 } });
    expect(g.weights[6]).toBe(2);
    expect(toGridData(g)).toEqual(data);
  });

  it.each([
    [['S.', '.S'], 'exactly one start'],
    [['S.', '..'], 'one start and one end'],
    [['S.', '.EE'], 'same length'],
    [['S.x', '..E'], "Unexpected grid character 'x'"],
    [['SE'], 'Grid size'],
  ])('rejects an invalid grid %j', (cells, message) => {
    expect(() => fromGridData({ cells })).toThrow(message);
  });

  it('never puts a wall on the start or the end', () => {
    const g = createGrid(5, 5);
    expect(setWall(g, g.start, true)).toBe(g);
    const walled = setWall(g, { row: 0, col: 0 }, true);
    expect(walled.walls[0]).toBe(true);
    expect(setWall(walled, { row: 0, col: 0 }, false).walls[0]).toBe(false);
    expect(clearWalls(walled).walls.some(Boolean)).toBe(false);
  });

  it('moves an endpoint onto a free cell, clearing a wall there, but not onto the other endpoint', () => {
    const g = setWall(createGrid(5, 5), { row: 0, col: 0 }, true);
    const moved = moveEndpoint(g, 'start', { row: 0, col: 0 });
    expect(moved.start).toEqual({ row: 0, col: 0 });
    expect(moved.walls[0]).toBe(false);
    expect(moveEndpoint(moved, 'start', moved.end)).toBe(moved);
  });

  it('resizes while keeping walls and pulling the endpoints inside', () => {
    let g = createGrid(10, 10);
    g = setWall(g, { row: 1, col: 1 }, true);
    g = moveEndpoint(g, 'end', { row: 9, col: 9 });
    const small = resizeGrid(g, 5, 5);
    expect(small).toMatchObject({ rows: 5, cols: 5, end: { row: 4, col: 4 } });
    expect(small.walls[1 * 5 + 1]).toBe(true);
    expect(small.start).not.toEqual(small.end);
  });
});
