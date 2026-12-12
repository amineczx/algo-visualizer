import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { StepClock, randomArray, speedToStepsPerSecond } from '../../algorithms';
import { prefersReducedMotion } from '../../core/a11y/reduced-motion';
import { AlgorithmService } from '../../core/api/algorithm.service';
import { RunService } from '../../core/api/run.service';
import {
  ALGORITHM_LABELS,
  ARRAY_MAX_SIZE,
  ARRAY_MIN_SIZE,
  SORTING_CODES,
  Scenario,
  SortingAlgorithmCode,
  isGridData,
  isSortingCode,
} from '../../core/models';
import { ScenarioActions } from '../../shared/scenarios/scenario-actions.service';
import { AlgorithmInfoComponent } from '../../shared/components/algorithm-info.component';
import { IconComponent } from '../../shared/components/icon.component';
import { SortBarsComponent } from './sort-bars.component';
import { SortLane } from './sort-lane';

type Mode = 'single' | 'compare';

const DEFAULT_SIZE = 40;
const DEFAULT_SPEED = 60;

/**
 * Home page: animated sorting, with an optional side-by-side comparison of two algorithms on the
 * same array. The engine (recorded steps, metrics, stopwatch) does the work; this component only
 * drives the animation loop and renders frames.
 */
@Component({
  selector: 'app-visualizer-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, SortBarsComponent, AlgorithmInfoComponent, IconComponent],
  templateUrl: './visualizer-page.component.html',
  styleUrl: './visualizer-page.component.scss',
  host: { '(document:keydown)': 'onKeydown($event)' },
})
export class VisualizerPageComponent {
  private readonly runService = inject(RunService);
  private readonly scenarioActions = inject(ScenarioActions);
  protected readonly catalogue = inject(AlgorithmService);

  /** Set by the scenario page (/scenarios/:id): the visualizer then starts on the saved array. */
  readonly scenario = input<Scenario | null>(null);
  /** Scenario whose array is on screen; runs are linked to it until the array changes. */
  protected readonly scenarioId = signal<number | null>(null);

  protected readonly codes = SORTING_CODES;
  protected readonly minSize = ARRAY_MIN_SIZE;
  protected readonly maxSize = ARRAY_MAX_SIZE;

  protected readonly mode = signal<Mode>('single');
  protected readonly size = signal(DEFAULT_SIZE);
  protected readonly speed = signal(DEFAULT_SPEED);
  protected readonly playing = signal(false);
  private readonly input = signal<readonly number[]>(randomArray(DEFAULT_SIZE));

  protected readonly laneA = new SortLane('BUBBLE_SORT', this.input());
  protected readonly laneB = new SortLane('QUICK_SORT', this.input());
  protected readonly lanes = computed(() => (this.mode() === 'compare' ? [this.laneA, this.laneB] : [this.laneA]));

  /** Changes on every frame: the derived button states below are recomputed from it. */
  private readonly tick = signal(0);
  protected readonly allDone = computed(() => (this.tick(), this.lanes().every((l) => l.frame().done)));
  protected readonly atStart = computed(() => (this.tick(), this.lanes().every((l) => l.frame().position === 0)));

  /** Comparison mode: the lane that needs fewer steps finishes first at the same speed. */
  protected readonly winner = computed(() => {
    if (this.mode() !== 'compare' || !this.allDone()) return null;
    const a = this.laneA.frame().length;
    const b = this.laneB.frame().length;
    if (a === b) return 'tie';
    return a < b ? this.label(this.laneA.code()) : this.label(this.laneB.code());
  });

  protected readonly announcement = signal('');

  private readonly clock = new StepClock(speedToStepsPerSecond(DEFAULT_SPEED));
  private frameId: number | null = null;
  private lastTimestamp = 0;

  constructor() {
    this.catalogue.load();
    inject(DestroyRef).onDestroy(() => this.stopLoop());
    effect(() => {
      const scenario = this.scenario();
      if (scenario && typeof scenario === 'object' && !isGridData(scenario.inputData)) {
        untracked(() => this.loadScenario(scenario, scenario.inputData as number[]));
      }
    });
  }

  private loadScenario(scenario: Scenario, values: readonly number[]): void {
    this.pause();
    this.mode.set('single');
    this.size.set(values.length);
    this.input.set([...values]);
    this.laneA.load(this.input(), isSortingCode(scenario.algorithmCode) ? scenario.algorithmCode : this.laneA.code());
    this.laneB.load(this.input());
    this.scenarioId.set(scenario.id);
    this.tick.update((t) => t + 1);
  }

  protected saveScenario(): void {
    this.pause();
    const values = [...this.input()];
    this.scenarioActions
      .save(
        { algorithmCode: this.laneA.code(), inputType: 'ARRAY', inputData: values },
        `${this.label(this.laneA.code())} · ${values.length} valeurs`,
      )
      .subscribe({ next: (saved) => this.scenarioId.set(saved.id), error: () => undefined });
  }

  protected label(code: SortingAlgorithmCode): string {
    return this.catalogue.find(code)?.name ?? ALGORITHM_LABELS[code];
  }

  /** Merge sort writes into a buffer instead of swapping. */
  protected swapLabel(code: SortingAlgorithmCode): string {
    return code === 'MERGE_SORT' ? 'Écritures' : 'Échanges';
  }

  protected formatSeconds(ms: number): string {
    return (ms / 1000).toFixed(1) + ' s';
  }

  // ------------------------------------------------------------------ controls

  protected togglePlay(): void {
    if (this.playing()) {
      this.pause();
    } else {
      this.play();
    }
  }

  protected play(): void {
    if (this.allDone()) {
      this.lanes().forEach((l) => l.restart());
    }
    if (prefersReducedMotion()) {
      // no animation: show the result at once
      this.lanes().forEach((l) => l.finish());
      this.afterSteps();
      return;
    }
    this.lanes().forEach((l) => l.startClock());
    this.playing.set(true);
    this.clock.reset();
    this.lastTimestamp = performance.now();
    this.frameId = requestAnimationFrame((t) => this.loop(t));
  }

  protected pause(): void {
    this.stopLoop();
    this.playing.set(false);
    this.lanes().forEach((l) => {
      l.stopClock();
      l.refreshClock();
    });
  }

  protected stepForward(): void {
    this.pause();
    this.lanes().forEach((l) => l.forward(1));
    this.afterSteps();
  }

  protected stepBack(): void {
    this.pause();
    this.lanes().forEach((l) => l.back(1));
    this.tick.update((t) => t + 1);
  }

  protected reset(): void {
    this.pause();
    this.lanes().forEach((l) => l.restart());
    this.tick.update((t) => t + 1);
    this.announcement.set('Réinitialisé');
  }

  protected newArray(): void {
    this.pause();
    this.input.set(randomArray(this.size()));
    this.scenarioId.set(null);
    this.laneA.load(this.input());
    this.laneB.load(this.input());
    this.tick.update((t) => t + 1);
    this.announcement.set(`Nouveau tableau de ${this.size()} valeurs`);
  }

  protected setSize(value: number): void {
    this.size.set(Math.min(ARRAY_MAX_SIZE, Math.max(ARRAY_MIN_SIZE, Math.round(value))));
    this.newArray();
  }

  protected setSpeed(value: number): void {
    this.speed.set(value);
    this.clock.stepsPerSecond = speedToStepsPerSecond(value);
  }

  protected setAlgorithm(lane: SortLane, code: SortingAlgorithmCode): void {
    this.pause();
    lane.load(this.input(), code);
    // both lanes restart together so that the comparison stays fair
    this.lanes().forEach((l) => l.restart());
    this.tick.update((t) => t + 1);
  }

  protected setMode(mode: Mode): void {
    if (mode === this.mode()) return;
    this.pause();
    if (mode === 'compare' && this.laneB.code() === this.laneA.code()) {
      this.laneB.load(this.input(), this.laneA.code() === 'QUICK_SORT' ? 'MERGE_SORT' : 'QUICK_SORT');
    }
    this.mode.set(mode);
    this.lanes().forEach((l) => l.restart());
    this.tick.update((t) => t + 1);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const target = event.target;
    const inControl = target instanceof Element && target.closest('input, select, textarea, button, a, [contenteditable]');
    if (event.ctrlKey || event.metaKey || event.altKey || inControl) {
      return;
    }
    const actions: Record<string, () => void> = {
      ' ': () => this.togglePlay(),
      ArrowRight: () => this.stepForward(),
      ArrowLeft: () => this.stepBack(),
      r: () => this.reset(),
      n: () => this.newArray(),
    };
    const action = actions[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  }

  // ------------------------------------------------------------------ animation loop

  private loop(timestamp: number): void {
    const steps = this.clock.tick(timestamp - this.lastTimestamp);
    this.lastTimestamp = timestamp;
    for (const lane of this.lanes()) {
      if (steps > 0 && !lane.done) lane.forward(steps);
      lane.refreshClock();
    }
    this.afterSteps();
    if (this.allDone()) {
      this.pause();
    } else if (this.playing()) {
      this.frameId = requestAnimationFrame((t) => this.loop(t));
    }
  }

  private stopLoop(): void {
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
  }

  /** Records the runs that just completed and announces the end to screen readers. */
  private afterSteps(): void {
    this.tick.update((t) => t + 1);
    for (const lane of this.lanes()) {
      const run = lane.takeRunToReport();
      if (!run) continue;
      const scenarioId = this.scenarioId();
      if (scenarioId !== null) run.scenarioId = scenarioId;
      const { comparisons, swaps } = lane.frame().metrics;
      this.announcement.set(`${this.label(lane.code())} terminé : ${comparisons} comparaisons, ${swaps} ${this.swapLabel(lane.code()).toLowerCase()}`);
      lane.report.set('saving');
      this.runService.record(run).subscribe({
        next: () => lane.report.set('saved'),
        error: () => lane.report.set('error'),
      });
    }
  }
}
