/**
 * Moves through a recorded list of steps. `position` is the number of steps applied: 0 = initial
 * state, steps.length = final state. Subclasses apply a step to their state and undo it, which makes
 * "one step back" O(1) without storing a snapshot per step.
 */
export abstract class Playback<S> {
  private index = 0;

  protected constructor(protected readonly steps: readonly S[]) {}

  get position(): number {
    return this.index;
  }

  get length(): number {
    return this.steps.length;
  }

  get done(): boolean {
    return this.index >= this.steps.length;
  }

  get atStart(): boolean {
    return this.index === 0;
  }

  /** Last applied step, null at the initial state. */
  get current(): S | null {
    return this.index > 0 ? this.steps[this.index - 1] : null;
  }

  /** Applies up to `count` steps; returns how many were applied. */
  forward(count = 1): number {
    let applied = 0;
    while (applied < count && this.index < this.steps.length) {
      this.apply(this.steps[this.index]);
      this.index++;
      applied++;
    }
    return applied;
  }

  /** Undoes up to `count` steps; returns how many were undone. */
  back(count = 1): number {
    let undone = 0;
    while (undone < count && this.index > 0) {
      this.index--;
      this.revert(this.steps[this.index]);
      undone++;
    }
    return undone;
  }

  reset(): void {
    this.back(this.index);
  }

  finish(): void {
    this.forward(this.steps.length - this.index);
  }

  protected abstract apply(step: S): void;

  protected abstract revert(step: S): void;
}
