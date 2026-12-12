package com.amine.algovisualizer;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.Statement;
import java.util.List;
import java.util.Map;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.testcontainers.containers.PostgreSQLContainer;

/**
 * The demo migration is only loaded by the dev profile, so the other tests never run it. This test
 * applies all migrations (schema + demo) on a dedicated container and checks the result.
 */
class DemoDataMigrationTest {

    private static PostgreSQLContainer<?> postgres;
    private static SingleConnectionDataSource dataSource;
    private static JdbcTemplate jdbc;

    @BeforeAll
    static void startDatabase() {
        postgres = new PostgreSQLContainer<>("postgres:16-alpine");
        postgres.start();
        dataSource = new SingleConnectionDataSource(postgres.getJdbcUrl(), postgres.getUsername(),
                postgres.getPassword(), true);
        jdbc = new JdbcTemplate(dataSource);
        Flyway.configure().dataSource(dataSource)
                .locations("classpath:db/migration", "classpath:db/demo")
                .load().migrate();
    }

    @AfterAll
    static void stopDatabase() {
        dataSource.destroy();
        postgres.stop();
    }

    @Test
    void createsThreeQuizzesPerAlgorithmWithExactlyOneCorrectChoicePerQuestion() {
        List<Map<String, Object>> perAlgorithm = jdbc.queryForList(
                "SELECT a.code, count(q.id) AS quizzes FROM algorithms a LEFT JOIN quizzes q ON q.algorithm_id = a.id "
                        + "GROUP BY a.code");
        assertThat(perAlgorithm).hasSize(6).allSatisfy(row -> assertThat(row.get("quizzes")).isEqualTo(3L));

        assertThat(count("SELECT count(*) FROM quiz_questions")).isEqualTo(54);
        assertThat(count("SELECT count(*) FROM (SELECT question_id FROM quiz_choices GROUP BY question_id "
                + "HAVING count(*) FILTER (WHERE correct) <> 1) wrong")).isZero();
    }

    @Test
    void createsADemoUserWithAWorkingPasswordAndValidPublicScenarios() {
        String hash = jdbc.queryForObject("SELECT password_hash FROM users WHERE email = 'demo@algovisualizer.dev'",
                String.class);
        assertThat(new BCryptPasswordEncoder().matches("demo1234", hash)).isTrue();
        assertThat(count("SELECT count(*) FROM scenarios WHERE is_public")).isEqualTo(6);
        assertThat(count("SELECT count(*) FROM user_progress WHERE completed")).isEqualTo(1);
        assertThat(count("SELECT count(*) FROM runs WHERE user_id IS NULL")).isEqualTo(23);
    }

    @Test
    void isIdempotent() throws Exception {
        int quizzes = count("SELECT count(*) FROM quizzes");
        int choices = count("SELECT count(*) FROM quiz_choices");
        int runs = count("SELECT count(*) FROM runs");
        int scenarios = count("SELECT count(*) FROM scenarios");

        // what Flyway does when the checksum of the repeatable migration changes
        String script = new ClassPathResource("db/demo/R__demo_data.sql").getContentAsString(StandardCharsets.UTF_8);
        try (Connection connection = dataSource.getConnection(); Statement statement = connection.createStatement()) {
            statement.execute(script);
        }

        assertThat(count("SELECT count(*) FROM quizzes")).isEqualTo(quizzes);
        assertThat(count("SELECT count(*) FROM quiz_choices")).isEqualTo(choices);
        assertThat(count("SELECT count(*) FROM runs")).isEqualTo(runs);
        assertThat(count("SELECT count(*) FROM scenarios")).isEqualTo(scenarios);
    }

    private static int count(String sql) {
        Integer value = jdbc.queryForObject(sql, Integer.class);
        return value == null ? 0 : value;
    }
}
