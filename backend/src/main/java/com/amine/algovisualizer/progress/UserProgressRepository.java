package com.amine.algovisualizer.progress;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * The progress row is updated with {@code INSERT ... ON CONFLICT DO UPDATE}: a single atomic
 * statement, so two concurrent runs of the same user can neither lose an increment nor both try
 * to insert the first row (a read-modify-write in Java would have both problems).
 */
public interface UserProgressRepository extends JpaRepository<UserProgress, UserProgress.Key> {

    List<UserProgress> findByUserId(UUID userId);

    Optional<UserProgress> findByUserIdAndAlgorithmId(UUID userId, Long algorithmId);

    @Modifying(flushAutomatically = true)
    @Query(nativeQuery = true, value = """
            INSERT INTO user_progress AS p (user_id, algorithm_id, runs_count, completed, last_activity_at)
            VALUES (:userId, :algorithmId, 1, FALSE, now())
            ON CONFLICT (user_id, algorithm_id) DO UPDATE SET
                runs_count       = p.runs_count + 1,
                completed        = p.completed
                                   OR (p.runs_count + 1 >= :requiredRuns
                                       AND COALESCE(p.best_quiz_score, 0) >= :passingScore),
                last_activity_at = now()
            """)
    int recordRun(@Param("userId") UUID userId, @Param("algorithmId") Long algorithmId,
                  @Param("requiredRuns") int requiredRuns, @Param("passingScore") int passingScore);

    /** GREATEST ignores NULL in PostgreSQL: the first attempt simply becomes the best score. */
    @Modifying(flushAutomatically = true)
    @Query(nativeQuery = true, value = """
            INSERT INTO user_progress AS p (user_id, algorithm_id, runs_count, best_quiz_score, completed, last_activity_at)
            VALUES (:userId, :algorithmId, 0, :score, FALSE, now())
            ON CONFLICT (user_id, algorithm_id) DO UPDATE SET
                best_quiz_score  = GREATEST(p.best_quiz_score, :score),
                completed        = p.completed
                                   OR (p.runs_count >= :requiredRuns
                                       AND GREATEST(p.best_quiz_score, :score) >= :passingScore),
                last_activity_at = now()
            """)
    int recordQuizScore(@Param("userId") UUID userId, @Param("algorithmId") Long algorithmId,
                        @Param("score") int score, @Param("requiredRuns") int requiredRuns,
                        @Param("passingScore") int passingScore);
}
