package com.amine.algovisualizer.progress.dto;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import java.time.Instant;
import java.util.List;

/**
 * Progress over the whole catalogue: every algorithm is listed, even without any activity.
 *
 * @param overallPercentage average of the completion percentages
 */
public record ProgressResponse(int overallPercentage, int completedCount, int totalAlgorithms,
                               List<AlgorithmProgress> algorithms) {

    /**
     * @param bestQuizScore best quiz percentage, omitted before the first attempt
     */
    public record AlgorithmProgress(AlgorithmCode algorithmCode, String algorithmName, int runsCount,
                                    int requiredRuns, Integer bestQuizScore, int passingScore, boolean completed,
                                    int completionPercentage, Instant lastActivityAt) {
    }
}
