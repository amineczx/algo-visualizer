package com.amine.algovisualizer.progress;

/**
 * Completion rule of an algorithm: at least 3 runs and a quiz passed with 80 % or more.
 * The completion percentage gives half of the weight to each part, so that the progress bar
 * moves with every run and every quiz improvement.
 */
public final class ProgressPolicy {

    public static final int REQUIRED_RUNS = 3;
    public static final int PASSING_SCORE = 80;

    private ProgressPolicy() {
    }

    public static boolean isPassing(int percentage) {
        return percentage >= PASSING_SCORE;
    }

    /** 0 to 100: runs count for 50 (one third per run), the best quiz score for 50 (up to 80 %). */
    public static int completionPercentage(int runsCount, Integer bestQuizScore) {
        double runsPart = Math.min(runsCount, REQUIRED_RUNS) / (double) REQUIRED_RUNS;
        double quizPart = bestQuizScore == null ? 0 : Math.min(bestQuizScore, PASSING_SCORE) / (double) PASSING_SCORE;
        return (int) Math.floor(50 * runsPart + 50 * quizPart);
    }
}
