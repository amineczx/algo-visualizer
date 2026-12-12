package com.amine.algovisualizer.leaderboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.amine.algovisualizer.support.AbstractIntegrationTest;
import com.amine.algovisualizer.support.QuizFixtures;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class LeaderboardIntegrationTest extends AbstractIntegrationTest {

    private long quizA;
    private long quizB;

    @BeforeEach
    void setUp() {
        quizA = QuizFixtures.create(jdbcTemplate, "BUBBLE_SORT", "Quiz A", 5).quizId();
        quizB = QuizFixtures.create(jdbcTemplate, "DIJKSTRA", "Quiz B", 5).quizId();
    }

    @Test
    void sumsTheBestScoreOfEachQuizAndHidesEmails() throws Exception {
        UUID alice = user("alice");
        UUID bob = user("bob");
        // alice retries quiz A: only her best score (4) counts, plus 5 on quiz B = 9
        attempt(alice, quizA, 2, 1);
        attempt(alice, quizA, 4, 1);
        attempt(alice, quizB, 5, 1);
        // bob: 5 on quiz A only
        attempt(bob, quizA, 5, 1);

        String body = mockMvc.perform(get("/api/leaderboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.period").value("ALL"))
                .andExpect(jsonPath("$.since").doesNotExist())
                .andExpect(jsonPath("$.entries", hasSize(2)))
                .andExpect(jsonPath("$.entries[0].rank").value(1))
                .andExpect(jsonPath("$.entries[0].username").value("alice"))
                .andExpect(jsonPath("$.entries[0].totalScore").value(9))
                .andExpect(jsonPath("$.entries[0].quizzesPlayed").value(2))
                .andExpect(jsonPath("$.entries[1].username").value("bob"))
                .andExpect(jsonPath("$.entries[1].totalScore").value(5))
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain("@");
    }

    @Test
    void periodOnlyCountsRecentAttempts() throws Exception {
        UUID alice = user("alice");
        UUID bob = user("bob");
        attempt(alice, quizA, 5, 40);   // 40 days ago: only in ALL
        attempt(bob, quizA, 3, 10);     // 10 days ago: in MONTH and ALL
        attempt(bob, quizB, 1, 2);      // 2 days ago: in WEEK too

        mockMvc.perform(get("/api/leaderboard?period=WEEK"))
                .andExpect(jsonPath("$.period").value("WEEK"))
                .andExpect(jsonPath("$.since").isNotEmpty())
                .andExpect(jsonPath("$.entries", hasSize(1)))
                .andExpect(jsonPath("$.entries[0].username").value("bob"))
                .andExpect(jsonPath("$.entries[0].totalScore").value(1));
        mockMvc.perform(get("/api/leaderboard?period=MONTH"))
                .andExpect(jsonPath("$.entries", hasSize(1)))
                .andExpect(jsonPath("$.entries[0].totalScore").value(4));
        mockMvc.perform(get("/api/leaderboard?period=ALL"))
                .andExpect(jsonPath("$.entries[0].username").value("alice"))
                .andExpect(jsonPath("$.entries[0].totalScore").value(5))
                .andExpect(jsonPath("$.entries[1].totalScore").value(4));
    }

    @Test
    void tiesShareTheSameRank() throws Exception {
        attempt(user("alice"), quizA, 3, 1);
        attempt(user("bob"), quizA, 3, 1);
        attempt(user("carol"), quizA, 1, 1);

        mockMvc.perform(get("/api/leaderboard"))
                .andExpect(jsonPath("$.entries[0].rank").value(1))
                .andExpect(jsonPath("$.entries[1].rank").value(1))
                .andExpect(jsonPath("$.entries[2].rank").value(3));
    }

    @Test
    void disabledAccountsAreExcluded() throws Exception {
        UUID alice = user("alice");
        attempt(alice, quizA, 5, 1);
        jdbcTemplate.update("UPDATE users SET enabled = FALSE WHERE id = ?", alice);

        mockMvc.perform(get("/api/leaderboard")).andExpect(jsonPath("$.entries", hasSize(0)));
    }

    @Test
    void returnsAtMost20Entries() throws Exception {
        for (int i = 0; i < 25; i++) {
            attempt(user("player" + i), quizA, i % 6, 1);
        }

        mockMvc.perform(get("/api/leaderboard")).andExpect(jsonPath("$.entries", hasSize(20)));
    }

    @Test
    void unknownPeriodGives400() throws Exception {
        mockMvc.perform(get("/api/leaderboard?period=YEAR")).andExpect(status().isBadRequest());
    }

    private UUID user(String username) {
        return jdbcTemplate.queryForObject("INSERT INTO users (email, username, password_hash) VALUES (?, ?, 'x') "
                + "RETURNING id", UUID.class, username + "@example.com", username);
    }

    private void attempt(UUID userId, long quizId, int score, int daysAgo) {
        jdbcTemplate.update("INSERT INTO quiz_attempts (user_id, quiz_id, score, max_score, answers, created_at) "
                + "VALUES (?, ?, ?, 5, '[]', now() - make_interval(days => ?))", userId, quizId, score, daysAgo);
    }
}
