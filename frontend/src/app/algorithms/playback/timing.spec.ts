import { recordSort, bubbleSort } from '../sorting';
import { SortPlayback } from './sort-playback';
import { StepClock, Stopwatch, speedToStepsPerSecond } from './timing';

describe('Stopwatch', () => {
  it('does not count paused time', () => {
    let now = 1000;
    const watch = new Stopwatch(() => now);
    watch.start();
    now += 300;
    watch.pause();
    now += 5000;
    expect(watch.elapsedMs()).toBe(300);
    watch.start();
    now += 200;
    expect(watch.elapsedMs()).toBe(500);
    watch.reset();
    expect(watch.elapsedMs()).toBe(0);
  });
});

describe('StepClock', () => {
  it('keeps the exact speed whatever the frame rate', () => {
    const clock = new StepClock(10);
    let total = 0;
    for (let i = 0; i < 60; i++) total += clock.tick(1000 / 60);
    expect(total).toBe(10);
  });

  it('caps a very long frame', () => {
    expect(new StepClock(1000).tick(60_000)).toBe(250);
  });

  it('maps the speed slider exponentially from 2 to 2000 steps per second', () => {
    expect(speedToStepsPerSecond(1)).toBe(2);
    expect(speedToStepsPerSecond(100)).toBe(2000);
    expect(speedToStepsPerSecond(50)).toBeGreaterThan(speedToStepsPerSecond(49));
  });
});

describe('SortPlayback', () => {
  it('steps forwards, backwards and resets', () => {
    const recording = recordSort(bubbleSort, [3, 1, 2]);
    const playback = new SortPlayback(recording);
    expect(playback.frame()).toMatchObject({ array: [3, 1, 2], position: 0, highlight: null });

    playback.forward(); // compare 3 > 1
    expect(playback.frame().highlight).toEqual({ type: 'compare', indices: [0, 1], pivot: undefined });
    playback.forward(); // swap
    expect(playback.frame().array).toEqual([1, 3, 2]);
    expect(playback.metrics).toEqual({ comparisons: 1, swaps: 1 });

    playback.back();
    expect(playback.frame().array).toEqual([3, 1, 2]);

    playback.finish();
    expect(playback.frame()).toMatchObject({ array: [1, 2, 3], sorted: [true, true, true], done: true });
    expect(playback.metrics).toEqual(recording.result.metrics);

    playback.reset();
    expect(playback.frame()).toMatchObject({ array: [3, 1, 2], sorted: [false, false, false], position: 0 });
  });
});
