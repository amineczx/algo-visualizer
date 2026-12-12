package com.amine.algovisualizer.leaderboard;

import java.time.Duration;
import java.time.Instant;

/** Rolling windows: WEEK is the last 7 days, MONTH the last 30 days. */
public enum LeaderboardPeriod {
    WEEK(Duration.ofDays(7)),
    MONTH(Duration.ofDays(30)),
    ALL(null);

    private final Duration window;

    LeaderboardPeriod(Duration window) {
        this.window = window;
    }

    /** @return the start of the window, or {@code null} for ALL */
    public Instant since(Instant now) {
        return window == null ? null : now.minus(window);
    }
}
