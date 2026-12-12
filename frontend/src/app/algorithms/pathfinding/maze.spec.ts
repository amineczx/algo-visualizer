import { seededRandom } from '../random';
import { recordDijkstra } from './dijkstra';
import { indexOf } from './grid';
import { generateMaze } from './maze';

describe('generateMaze', () => {
  it.each([
    [21, 41],
    [20, 40],
    [3, 5],
    [50, 50],
  ])('builds a %ix%i maze where the end is always reachable', (rows, cols) => {
    const maze = generateMaze(rows, cols, seededRandom(rows * cols));
    expect(maze.walls[indexOf(maze, maze.start)]).toBe(false);
    expect(maze.walls[indexOf(maze, maze.end)]).toBe(false);
    expect(recordDijkstra(maze).result.found).toBe(true);
    expect(maze.walls.filter(Boolean).length).toBeGreaterThan(0);
  });

  it('falls back to an empty grid when there is no room for two rooms', () => {
    const tiny = generateMaze(3, 3);
    expect(tiny.walls.some(Boolean)).toBe(false);
  });
});
