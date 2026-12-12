package com.amine.algovisualizer.run.dto;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import java.util.List;

/** Averages of one algorithm, per input size range. Averages that do not apply are omitted. */
public record AlgorithmStatsResponse(AlgorithmCode algorithmCode, long totalRuns, List<SizeRangeStats> sizeRanges) {

    public record SizeRangeStats(String range, int minSize, int maxSize, long runsCount, Double avgComparisons,
                                 Double avgSwaps, Double avgVisitedNodes, Double avgPathLength,
                                 Double avgDurationMs) {
    }
}
