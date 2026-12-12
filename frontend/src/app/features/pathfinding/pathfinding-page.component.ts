import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  GRID_MAX,
  GRID_MIN,
  Grid,
  StepClock,
  clearWalls,
  fromGridData,
  generateMaze,
  randomWalls,
  resizeGrid,
  speedToStepsPerSecond,
  toGridData,
} from '../../algorithms';
import { prefersReducedMotion } from '../../core/a11y/reduced-motion';
import { AlgorithmService } from '../../core/api/algorithm.service';
import { RunService } from '../../core/api/run.service';
import { Scenario, isGridData } from '../../core/models';
import { ToastService } from '../../core/notifications/toast.service';
import { ScenarioActions } from '../../shared/scenarios/scenario-actions.service';
import { AlgorithmInfoComponent } from '../../shared/components/algorithm-info.component';
import { IconComponent } from '../../shared/components/icon.component';
import { GridBoardComponent } from './grid-board.component';
import { PathRunner, defaultGrid } from './path-runner';

const DEFAULT_SPEED = 55;

/** Dijkstra on an editable grid: draw walls, move start and end, then watch the exploration. */
@Component({
  selector: 'app-pathfinding-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, GridBoardComponent, AlgorithmInfoComponent, IconComponent],
  templateUrl: './pathfinding-page.component.html',
  styleUrl: './pathfinding-page.component.scss',
  host: { '(document:keydown)': 'onKeydown($event)' },
})
export class PathfindingPageComponent {
  private readonly runService = inject(RunService);
  private readonly scenarioActions = inject(ScenarioActions);
  private readonly toasts = inject(ToastService);
  protected readonly catalogue = inject(AlgorithmService);

  /** Set by the scenario page (/scenarios/:id): the grid of the scenario is loaded. */
  readonly scenario = input<Scenario | null>(null);
  /** Scenario whose grid is on screen; any edit of the grid unlinks it. */
  protected readonly scenarioId = signal<number | null>(null);

  protected readonly minSize = GRID_MIN;
  protected readonly maxSize = GRID_MAX;

  protected readonly grid = signal<Grid>(defaultGrid(typeof window === 'undefined' ? 1024 : window.innerWidth));
  protected readonly speed = signal(DEFAULT_SPEED);
  protected readonly playing = signal(false);
  protected readonly runner = new PathRunner();
  protected readonly announcement = signal('');

  protected readonly frame = this.runner.frame;
  protected readonly done = computed(() => this.frame()?.done ?? false);
  protected readonly atStart = computed(() => (this.frame()?.position ?? 0) === 0);
  protected readonly wallCount = computed(() => this.grid().walls.filter(Boolean).length);

  private readonly clock = new StepClock(speedToStepsPerSecond(DEFAULT_SPEED));
  private frameId: number | null = null;
  private lastTimestamp = 0;

  constructor() {
    this.catalogue.load();
    inject(DestroyRef).onDestroy(() => this.stopLoop());
    effect(() => {
      const scenario = this.scenario();
      if (scenario && typeof scenario === 'object' && isGridData(scenario.inputData)) {
        const data = scenario.inputData;
        untracked(() => {
          try {
            this.setGrid(fromGridData(data));
            this.scenarioId.set(scenario.id);
          } catch {
            this.toasts.error("La grille de ce scénario n'est pas valide.");
          }
        });
      }
    });
  }

  protected saveScenario(): void {
    this.pause();
    const grid = this.grid();
    this.scenarioActions
      .save({ algorithmCode: 'DIJKSTRA', inputType: 'GRID', inputData: toGridData(grid) }, `Grille ${grid.rows}×${grid.cols}`)
      .subscribe({ next: (saved) => this.scenarioId.set(saved.id), error: () => undefined });
  }

  protected formatSeconds(ms: number): string {
    return (ms / 1000).toFixed(1) + ' s';
  }

  // ------------------------------------------------------------------ grid editing

  /** Any edit discards the current animation: the result would no longer match the grid. */
  protected setGrid(grid: Grid): void {
    this.pause();
    this.runner.clear();
    this.grid.set(grid);
    this.scenarioId.set(null);
  }

  protected resize(rows: number, cols: number): void {
    this.setGrid(resizeGrid(this.grid(), rows, cols));
  }

  protected clearWalls(): void {
    this.setGrid(clearWalls(this.grid()));
    this.announcement.set('Murs effacés');
  }

  protected randomWalls(): void {
    this.setGrid(randomWalls(clearWalls(this.grid()), 0.28));
    this.announcement.set('Murs aléatoires générés');
  }

  protected maze(): void {
    this.setGrid(generateMaze(this.grid().rows, this.grid().cols));
    this.announcement.set('Labyrinthe généré');
  }

  // ------------------------------------------------------------------ playback

  protected togglePlay(): void {
    if (this.playing()) this.pause();
    else this.play();
  }

  protected play(): void {
    this.runner.prepare(this.grid());
    if (this.runner.done) this.runner.restart();
    if (prefersReducedMotion()) {
      this.runner.finish();
      this.afterSteps();
      return;
    }
    this.runner.startClock();
    this.playing.set(true);
    this.clock.reset();
    this.lastTimestamp = performance.now();
    this.frameId = requestAnimationFrame((t) => this.loop(t));
  }

  protected pause(): void {
    this.stopLoop();
    this.playing.set(false);
    this.runner.stopClock();
  }

  protected stepForward(): void {
    this.pause();
    this.runner.prepare(this.grid());
    this.runner.forward(1);
    this.afterSteps();
  }

  protected stepBack(): void {
    this.pause();
    this.runner.back(1);
  }

  protected reset(): void {
    this.pause();
    this.runner.restart();
    this.announcement.set('Animation réinitialisée');
  }

  protected setSpeed(value: number): void {
    this.speed.set(value);
    this.clock.stepsPerSecond = speedToStepsPerSecond(value);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const target = event.target;
    const inControl = target instanceof Element && target.closest('input, select, textarea, button, a, [contenteditable], app-grid-board');
    if (event.ctrlKey || event.metaKey || event.altKey || inControl) return;
    const actions: Record<string, () => void> = {
      ' ': () => this.togglePlay(),
      ArrowRight: () => this.stepForward(),
      ArrowLeft: () => this.stepBack(),
      r: () => this.reset(),
    };
    const action = actions[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  }

  private loop(timestamp: number): void {
    const steps = this.clock.tick(timestamp - this.lastTimestamp);
    this.lastTimestamp = timestamp;
    if (steps > 0) this.runner.forward(steps);
    this.runner.refreshClock();
    this.afterSteps();
    if (this.runner.done) this.pause();
    else if (this.playing()) this.frameId = requestAnimationFrame((t) => this.loop(t));
  }

  private stopLoop(): void {
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
  }

  private afterSteps(): void {
    const run = this.runner.takeRunToReport();
    if (!run) return;
    const scenarioId = this.scenarioId();
    if (scenarioId !== null) run.scenarioId = scenarioId;
    this.announcement.set(
      run.pathLength !== undefined
        ? `Chemin trouvé : ${run.pathLength} déplacements, ${run.visitedNodes} cases visitées`
        : `Aucun chemin : ${run.visitedNodes} cases visitées`,
    );
    this.runner.report.set('saving');
    this.runService.record(run).subscribe({
      next: () => this.runner.report.set('saved'),
      error: () => this.runner.report.set('error'),
    });
  }
}
