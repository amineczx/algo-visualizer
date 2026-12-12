import { signal } from '@angular/core';
import { GridFrame, GridPlayback, Grid, Stopwatch, createGrid, recordDijkstra } from '../../algorithms';
import { ReportStatus, RunRequest } from '../../core/models';

/**
 * Dijkstra on the edited grid. The steps are recorded when the animation starts (the grid can change
 * until then); any edit of the grid discards the recording.
 */
export class PathRunner {
  readonly frame = signal<GridFrame | null>(null);
  readonly elapsedMs = signal(0);
  readonly report = signal<ReportStatus>('idle');
  /** null while not finished; false when the end cannot be reached. */
  readonly found = signal<boolean | null>(null);

  private playback: GridPlayback | null = null;
  private readonly stopwatch = new Stopwatch();
  private reported = false;

  get done(): boolean {
    return this.playback?.done ?? false;
  }

  get atStart(): boolean {
    return !this.playback || this.playback.atStart;
  }

  /** Records the steps for this grid if needed. */
  prepare(grid: Grid): void {
    if (!this.playback || this.playback.recording.grid !== grid) {
      this.playback = new GridPlayback(recordDijkstra(grid));
      this.stopwatch.reset();
      this.reported = false;
      this.report.set('idle');
      this.refresh();
    }
  }

  /** Forgets the animation (after an edit of the grid). */
  clear(): void {
    this.playback = null;
    this.stopwatch.reset();
    this.reported = false;
    this.report.set('idle');
    this.found.set(null);
    this.frame.set(null);
    this.elapsedMs.set(0);
  }

  restart(): void {
    this.playback?.reset();
    this.stopwatch.reset();
    this.reported = false;
    this.report.set('idle');
    this.refresh();
  }

  startClock(): void {
    if (!this.done) this.stopwatch.start();
  }

  stopClock(): void {
    this.stopwatch.pause();
    this.elapsedMs.set(this.stopwatch.elapsedMs());
  }

  forward(steps: number): void {
    this.playback?.forward(steps);
    if (this.done) this.stopwatch.pause();
    this.refresh();
  }

  back(steps: number): void {
    this.playback?.back(steps);
    this.refresh();
  }

  finish(): void {
    this.playback?.finish();
    this.stopwatch.pause();
    this.refresh();
  }

  refreshClock(): void {
    this.elapsedMs.set(this.stopwatch.elapsedMs());
  }

  takeRunToReport(): RunRequest | null {
    if (!this.playback || !this.done || this.reported) {
      return null;
    }
    this.reported = true;
    const { grid, result } = this.playback.recording;
    const run: RunRequest = {
      algorithmCode: 'DIJKSTRA',
      inputSize: grid.rows * grid.cols,
      comparisons: result.comparisons,
      visitedNodes: result.visitedNodes,
      durationMs: this.stopwatch.elapsedMs(),
    };
    if (result.pathLength !== null) run.pathLength = result.pathLength;
    return run;
  }

  private refresh(): void {
    const playback = this.playback;
    this.frame.set(playback ? playback.frame() : null);
    this.found.set(playback?.done ? playback.recording.result.found : null);
    this.elapsedMs.set(this.stopwatch.elapsedMs());
  }
}

export function defaultGrid(viewportWidth: number): Grid {
  return viewportWidth < 700 ? createGrid(15, 15) : createGrid(21, 41);
}
