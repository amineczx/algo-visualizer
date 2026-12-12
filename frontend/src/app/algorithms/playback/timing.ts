/** Time source in milliseconds; injectable so that tests control time. */
export type Now = () => number;

const defaultNow: Now = () => performance.now();

/**
 * Measures the time an animation actually runs: pauses are not counted. Its value is the
 * `durationMs` sent to the API.
 */
export class Stopwatch {
  private accumulated = 0;
  private startedAt: number | null = null;

  constructor(private readonly now: Now = defaultNow) {}

  get running(): boolean {
    return this.startedAt !== null;
  }

  start(): void {
    if (this.startedAt === null) {
      this.startedAt = this.now();
    }
  }

  pause(): void {
    if (this.startedAt !== null) {
      this.accumulated += this.now() - this.startedAt;
      this.startedAt = null;
    }
  }

  reset(): void {
    this.accumulated = 0;
    this.startedAt = null;
  }

  elapsedMs(): number {
    const running = this.startedAt === null ? 0 : this.now() - this.startedAt;
    return Math.round(this.accumulated + running);
  }
}

/**
 * Converts elapsed frame time into a whole number of steps for a given speed, carrying the fraction
 * over to the next frame: the speed stays exact whatever the frame rate (30, 60 or 144 Hz).
 */
export class StepClock {
  private carry = 0;

  constructor(public stepsPerSecond: number) {}

  /** Number of steps to play for a frame that lasted `deltaMs`. */
  tick(deltaMs: number): number {
    // a long pause between frames (hidden tab) must not replay thousands of steps at once
    const delta = Math.min(Math.max(deltaMs, 0), 250);
    this.carry += (delta * this.stepsPerSecond) / 1000;
    const steps = Math.floor(this.carry);
    this.carry -= steps;
    return steps;
  }

  reset(): void {
    this.carry = 0;
  }
}

/**
 * Speed slider (1..100) to steps per second, on an exponential scale: 1 = 2 steps/s (each
 * comparison readable), 100 = 2000 steps/s (a 200-value bubble sort in about 15 s).
 */
export function speedToStepsPerSecond(speed: number): number {
  const s = Math.min(100, Math.max(1, speed));
  return Math.round(2 * Math.pow(1000, (s - 1) / 99));
}
