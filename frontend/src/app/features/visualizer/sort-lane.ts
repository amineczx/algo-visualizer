import { signal } from '@angular/core';
import { SORTING_ALGORITHMS, SortFrame, SortPlayback, Stopwatch, recordSort } from '../../algorithms';
import { RunRequest, SortingAlgorithmCode } from '../../core/models';

export type ReportStatus = 'idle' | 'saving' | 'saved' | 'error';

/**
 * One algorithm running on one array: the recorded steps, the playback position, the stopwatch and
 * the state exposed to the template as signals. The comparison mode simply runs two lanes.
 */
export class SortLane {
  readonly code = signal<SortingAlgorithmCode>('BUBBLE_SORT');
  readonly frame = signal<SortFrame>(emptyFrame());
  readonly elapsedMs = signal(0);
  readonly report = signal<ReportStatus>('idle');

  private playback = new SortPlayback(recordSort(SORTING_ALGORITHMS.BUBBLE_SORT, []));
  private readonly stopwatch = new Stopwatch();
  /** The run of the current recording was already sent to the API. */
  private reported = false;

  constructor(code: SortingAlgorithmCode, input: readonly number[]) {
    this.load(input, code);
  }

  get done(): boolean {
    return this.playback.done;
  }

  get atStart(): boolean {
    return this.playback.atStart;
  }

  get totalSteps(): number {
    return this.playback.length;
  }

  load(input: readonly number[], code: SortingAlgorithmCode = this.code()): void {
    this.code.set(code);
    this.playback = new SortPlayback(recordSort(SORTING_ALGORITHMS[code], input));
    this.restart();
  }

  /** Back to the initial array; the next completion is a new run to record. */
  restart(): void {
    this.playback.reset();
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
  }

  forward(steps: number): void {
    this.playback.forward(steps);
    if (this.done) this.stopwatch.pause();
    this.refresh();
  }

  back(steps: number): void {
    this.playback.back(steps);
    this.refresh();
  }

  finish(): void {
    this.playback.finish();
    this.stopwatch.pause();
    this.refresh();
  }

  /** Called on every frame while playing, to update the elapsed time shown. */
  refreshClock(): void {
    this.elapsedMs.set(this.stopwatch.elapsedMs());
  }

  /** The run to send, once per completed recording; null if not finished or already sent. */
  takeRunToReport(): RunRequest | null {
    if (!this.done || this.reported) {
      return null;
    }
    this.reported = true;
    const { metrics } = this.playback.recording.result;
    return {
      algorithmCode: this.code(),
      inputSize: this.playback.recording.initial.length,
      comparisons: metrics.comparisons,
      swaps: metrics.swaps,
      durationMs: this.stopwatch.elapsedMs(),
    };
  }

  private refresh(): void {
    this.frame.set(this.playback.frame());
    this.elapsedMs.set(this.stopwatch.elapsedMs());
  }
}

function emptyFrame(): SortFrame {
  return { array: [], sorted: [], highlight: null, metrics: { comparisons: 0, swaps: 0 }, position: 0, length: 0, done: false };
}
