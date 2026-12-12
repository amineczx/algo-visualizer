import { Cell, PathMetrics, PathRecording, RecordedGridStep, indexOf } from '../pathfinding';
import { Playback } from './playback';

export interface GridFrame {
  visited: readonly boolean[];
  path: readonly boolean[];
  /** Cell touched by the last step. */
  current: Cell | null;
  metrics: PathMetrics & { pathLength: number };
  position: number;
  length: number;
  done: boolean;
}

export class GridPlayback extends Playback<RecordedGridStep> {
  private readonly visited: boolean[];
  private readonly path: boolean[];
  private pathCells = 0;

  constructor(readonly recording: PathRecording) {
    super(recording.steps);
    const size = recording.grid.rows * recording.grid.cols;
    this.visited = new Array<boolean>(size).fill(false);
    this.path = new Array<boolean>(size).fill(false);
  }

  get metrics(): GridFrame['metrics'] {
    const step = this.current;
    return {
      comparisons: step?.comparisons ?? 0,
      visitedNodes: step?.visitedNodes ?? 0,
      // moves revealed so far
      pathLength: Math.max(0, this.pathCells - 1),
    };
  }

  frame(): GridFrame {
    return {
      visited: [...this.visited],
      path: [...this.path],
      current: this.current?.cells[0] ?? null,
      metrics: this.metrics,
      position: this.position,
      length: this.length,
      done: this.done,
    };
  }

  protected apply(step: RecordedGridStep): void {
    const flags = step.type === 'visit' ? this.visited : this.path;
    step.cells.forEach((cell) => (flags[indexOf(this.recording.grid, cell)] = true));
    if (step.type === 'path') this.pathCells += step.cells.length;
  }

  protected revert(step: RecordedGridStep): void {
    const flags = step.type === 'visit' ? this.visited : this.path;
    step.cells.forEach((cell) => (flags[indexOf(this.recording.grid, cell)] = false));
    if (step.type === 'path') this.pathCells -= step.cells.length;
  }
}
