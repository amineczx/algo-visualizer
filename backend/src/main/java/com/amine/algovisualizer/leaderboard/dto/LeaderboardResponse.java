package com.amine.algovisualizer.leaderboard.dto;

import com.amine.algovisualizer.leaderboard.LeaderboardPeriod;
import java.time.Instant;
import java.util.List;

/**
 * Top players. Only usernames are exposed, never emails.
 *
 * @param since start of the period, omitted for ALL
 */
public record LeaderboardResponse(LeaderboardPeriod period, Instant since, List<Entry> entries) {

    /**
     * @param rank           ties share the same rank (1, 2, 2, 4...)
     * @param totalScore     sum of the best score obtained on each quiz during the period
     * @param quizzesPlayed  number of distinct quizzes attempted during the period
     */
    public record Entry(int rank, String username, long totalScore, int quizzesPlayed) {
    }
}
