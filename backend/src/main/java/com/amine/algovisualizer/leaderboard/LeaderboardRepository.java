package com.amine.algovisualizer.leaderboard;

import com.amine.algovisualizer.leaderboard.dto.LeaderboardResponse.Entry;
import java.sql.Types;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import org.springframework.jdbc.core.SqlParameterValue;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Leaderboard computed by PostgreSQL in one query:
 * <ol>
 *   <li>{@code best}: best score of each user on each quiz within the period (retrying a quiz
 *       does not inflate the total, only improving does)</li>
 *   <li>sum per user, ranked with {@code RANK()} (ties share a rank), disabled accounts excluded</li>
 * </ol>
 * The query selects the username only: no email can leak through this endpoint.
 */
@Repository
public class LeaderboardRepository {

    private static final String SQL = """
            WITH best AS (
                SELECT qa.user_id, qa.quiz_id, MAX(qa.score) AS best_score
                FROM quiz_attempts qa
                WHERE CAST(:since AS TIMESTAMPTZ) IS NULL OR qa.created_at >= CAST(:since AS TIMESTAMPTZ)
                GROUP BY qa.user_id, qa.quiz_id
            )
            SELECT RANK() OVER (ORDER BY SUM(b.best_score) DESC) AS rank,
                   u.username,
                   SUM(b.best_score)                             AS total_score,
                   COUNT(*)                                      AS quizzes_played
            FROM best b
            JOIN users u ON u.id = b.user_id
            WHERE u.enabled
            GROUP BY u.id, u.username
            ORDER BY total_score DESC, u.username
            LIMIT :limit
            """;

    private final JdbcClient jdbcClient;

    public LeaderboardRepository(JdbcClient jdbcClient) {
        this.jdbcClient = jdbcClient;
    }

    public List<Entry> top(Instant sinceOrNull, int limit) {
        return jdbcClient.sql(SQL)
                .param("since", new SqlParameterValue(Types.TIMESTAMP_WITH_TIMEZONE,
                        sinceOrNull == null ? null : OffsetDateTime.ofInstant(sinceOrNull, ZoneOffset.UTC)))
                .param("limit", limit)
                .query((rs, rowNum) -> new Entry(rs.getInt("rank"), rs.getString("username"),
                        rs.getLong("total_score"), rs.getInt("quizzes_played")))
                .list();
    }
}
