package com.amine.algovisualizer.run.dto;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import java.time.Instant;

public record RunResponse(Long id, AlgorithmCode algorithmCode, Long scenarioId, int inputSize, long comparisons,
                          Long swaps, Integer visitedNodes, Integer pathLength, long durationMs, Instant createdAt) {
}
