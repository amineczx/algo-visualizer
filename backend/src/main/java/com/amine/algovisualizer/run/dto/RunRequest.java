package com.amine.algovisualizer.run.dto;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

/**
 * Metrics reported by the front-end after an animation. Field-level rules are declared here;
 * the rules that depend on the algorithm category are checked by {@code RunMetricsValidator}.
 *
 * @param scenarioId  optional: the saved scenario that was played
 * @param comparisons element comparisons (sorting) or edge relaxations (Dijkstra)
 * @param swaps       sorting only: swaps or writes
 * @param pathLength  pathfinding only: number of cells of the shortest path, {@code null} if unreachable
 */
public record RunRequest(
        @NotNull AlgorithmCode algorithmCode,
        @Positive Long scenarioId,
        @NotNull @Min(1) @Max(2500) Integer inputSize,
        @NotNull @PositiveOrZero Long comparisons,
        @PositiveOrZero Long swaps,
        @PositiveOrZero Integer visitedNodes,
        @PositiveOrZero Integer pathLength,
        @NotNull @PositiveOrZero @Max(3_600_000) Long durationMs) {
}
