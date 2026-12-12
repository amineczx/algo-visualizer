import { RecordedSortStep, SortMetrics, SortRecording } from '../sorting';
import { Playback } from './playback';

export interface SortFrame {
  array: readonly number[];
  sorted: readonly boolean[];
  /** Indices highlighted by the last step, with its type. */
  highlight: { type: RecordedSortStep['type']; indices: readonly number[]; pivot?: number } | null;
  metrics: SortMetrics;
  position: number;
  length: number;
  done: boolean;
}

export class SortPlayback extends Playback<RecordedSortStep> {
  private readonly array: number[];
  private readonly sorted: boolean[];

  constructor(readonly recording: SortRecording) {
    super(recording.steps);
    this.array = [...recording.initial];
    this.sorted = new Array<boolean>(recording.initial.length).fill(false);
  }

  /** Metrics at the current position (cumulative values carried by the last step). */
  get metrics(): SortMetrics {
    const step = this.current;
    return step ? { comparisons: step.comparisons, swaps: step.swaps } : { comparisons: 0, swaps: 0 };
  }

  /** Immutable copy of the current state, for rendering. */
  frame(): SortFrame {
    const step = this.current;
    return {
      array: [...this.array],
      sorted: [...this.sorted],
      highlight: step && step.type !== 'markSorted' ? { type: step.type, indices: step.indices, pivot: step.pivot } : null,
      metrics: this.metrics,
      position: this.position,
      length: this.length,
      done: this.done,
    };
  }

  protected apply(step: RecordedSortStep): void {
    const a = this.array;
    switch (step.type) {
      case 'swap': {
        const [i, j] = step.indices;
        [a[i], a[j]] = [a[j], a[i]];
        break;
      }
      case 'overwrite':
        step.indices.forEach((index, k) => (a[index] = (step.values as readonly number[])[k]));
        break;
      case 'markSorted':
        step.indices.forEach((index) => (this.sorted[index] = true));
        break;
      case 'compare':
        break;
    }
  }

  protected revert(step: RecordedSortStep): void {
    const a = this.array;
    switch (step.type) {
      case 'swap': {
        const [i, j] = step.indices;
        [a[i], a[j]] = [a[j], a[i]];
        break;
      }
      case 'overwrite':
        step.indices.forEach((index, k) => (a[index] = (step.previous as readonly number[])[k]));
        break;
      case 'markSorted':
        step.indices.forEach((index) => (this.sorted[index] = false));
        break;
      case 'compare':
        break;
    }
  }
}
