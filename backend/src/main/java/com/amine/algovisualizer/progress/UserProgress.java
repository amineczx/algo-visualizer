package com.amine.algovisualizer.progress;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Immutable;

/**
 * Progress of one user on one algorithm (composite primary key). Read through JPA only: every
 * write goes through the atomic upserts of {@link UserProgressRepository}, hence {@link Immutable}.
 */
@Entity
@Table(name = "user_progress")
@IdClass(UserProgress.Key.class)
@Immutable
@Getter
@NoArgsConstructor
public class UserProgress {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Id
    @Column(name = "algorithm_id")
    private Long algorithmId;

    @Column(name = "runs_count", nullable = false)
    private int runsCount;

    /** Best quiz percentage for this algorithm, {@code null} before the first attempt. */
    @Column(name = "best_quiz_score")
    private Integer bestQuizScore;

    @Column(nullable = false)
    private boolean completed;

    @Column(name = "last_activity_at", nullable = false)
    private Instant lastActivityAt;

    /** Composite key: field names must match the {@code @Id} attributes of the entity. */
    public static class Key implements Serializable {

        private UUID userId;
        private Long algorithmId;

        protected Key() {
        }

        public Key(UUID userId, Long algorithmId) {
            this.userId = userId;
            this.algorithmId = algorithmId;
        }

        @Override
        public boolean equals(Object other) {
            return other instanceof Key key && Objects.equals(userId, key.userId)
                    && Objects.equals(algorithmId, key.algorithmId);
        }

        @Override
        public int hashCode() {
            return Objects.hash(userId, algorithmId);
        }
    }
}
