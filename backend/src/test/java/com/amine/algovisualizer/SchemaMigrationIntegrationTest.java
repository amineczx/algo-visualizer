package com.amine.algovisualizer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.amine.algovisualizer.support.AbstractIntegrationTest;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

/**
 * Checks that the Flyway migrations produce the expected schema and reference data,
 * and that the database constraints protect the data even if the application had a bug.
 */
class SchemaMigrationIntegrationTest extends AbstractIntegrationTest {

    @Test
    void algorithmCatalogueIsSeeded() {
        List<String> codes = jdbcTemplate.queryForList("SELECT code FROM algorithms ORDER BY id", String.class);
        assertThat(codes).containsExactly(
                "BUBBLE_SORT", "SELECTION_SORT", "INSERTION_SORT", "MERGE_SORT", "QUICK_SORT", "DIJKSTRA");

        Boolean dijkstraStable = jdbcTemplate.queryForObject(
                "SELECT stable FROM algorithms WHERE code = 'DIJKSTRA'", Boolean.class);
        assertThat(dijkstraStable).isNull();
    }

    @Test
    void emailsMustBeUniqueAndUsernamesUniqueIgnoringCase() {
        insertUser("alice@example.com", "Alice");

        assertThatThrownBy(() -> insertUser("alice@example.com", "other"))
                .isInstanceOf(DataIntegrityViolationException.class);
        assertThatThrownBy(() -> insertUser("bob@example.com", "alice"))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void roleIsRestrictedByCheckConstraint() {
        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO users (email, username, password_hash, role) VALUES ('x@example.com', 'xuser', 'h', 'ROOT')"))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void onlyOneCorrectChoicePerQuestion() {
        Long quizId = jdbcTemplate.queryForObject(
                "INSERT INTO quizzes (algorithm_id, title) SELECT id, 'Quiz' FROM algorithms WHERE code = 'BUBBLE_SORT' RETURNING id",
                Long.class);
        Long questionId = jdbcTemplate.queryForObject(
                "INSERT INTO quiz_questions (quiz_id, position, question_type, prompt, explanation) "
                        + "VALUES (?, 1, 'STABILITY', 'Is it stable?', 'Yes') RETURNING id",
                Long.class, quizId);
        jdbcTemplate.update("INSERT INTO quiz_choices (question_id, position, label, correct) VALUES (?, 1, 'Yes', TRUE)",
                questionId);

        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO quiz_choices (question_id, position, label, correct) VALUES (?, 2, 'No', TRUE)", questionId))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void deletingAUserCascadesToItsData() {
        UUID userId = insertUser("carol@example.com", "carol");
        jdbcTemplate.update("INSERT INTO runs (user_id, algorithm_id, input_size, comparisons, swaps, duration_ms) "
                + "SELECT ?, id, 10, 45, 20, 120 FROM algorithms WHERE code = 'BUBBLE_SORT'", userId);
        jdbcTemplate.update("INSERT INTO user_progress (user_id, algorithm_id, runs_count) "
                + "SELECT ?, id, 1 FROM algorithms WHERE code = 'BUBBLE_SORT'", userId);

        jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);

        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM runs", Integer.class)).isZero();
        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM user_progress", Integer.class)).isZero();
    }

    private UUID insertUser(String email, String username) {
        return jdbcTemplate.queryForObject(
                "INSERT INTO users (email, username, password_hash) VALUES (?, ?, 'hash') RETURNING id",
                UUID.class, email, username);
    }
}
