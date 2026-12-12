package com.amine.algovisualizer.support;

import java.util.ArrayList;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;

/** Inserts quizzes directly in the database, independently of the admin API. */
public final class QuizFixtures {

    private QuizFixtures() {
    }

    public record QuestionFixture(long questionId, long correctChoiceId, long wrongChoiceId) {
    }

    public record QuizFixture(long quizId, List<QuestionFixture> questions) {

        public QuestionFixture question(int index) {
            return questions.get(index);
        }
    }

    /** Creates a quiz with {@code questionCount} questions of 3 choices; the 2nd choice is the correct one. */
    public static QuizFixture create(JdbcTemplate jdbc, String algorithmCode, String title, int questionCount) {
        Long quizId = jdbc.queryForObject("INSERT INTO quizzes (algorithm_id, title, description) "
                + "SELECT id, ?, 'Test quiz' FROM algorithms WHERE code = ? RETURNING id", Long.class, title, algorithmCode);
        List<QuestionFixture> questions = new ArrayList<>();
        for (int position = 1; position <= questionCount; position++) {
            Long questionId = jdbc.queryForObject("INSERT INTO quiz_questions (quiz_id, position, question_type, prompt, "
                            + "explanation) VALUES (?, ?, 'COMPLEXITY', ?, ?) RETURNING id", Long.class,
                    quizId, position, "Question " + position, "Explanation " + position);
            Long wrong = insertChoice(jdbc, questionId, 1, "Wrong A", false);
            Long correct = insertChoice(jdbc, questionId, 2, "Right", true);
            insertChoice(jdbc, questionId, 3, "Wrong B", false);
            questions.add(new QuestionFixture(questionId, correct, wrong));
        }
        return new QuizFixture(quizId, questions);
    }

    private static Long insertChoice(JdbcTemplate jdbc, Long questionId, int position, String label, boolean correct) {
        return jdbc.queryForObject("INSERT INTO quiz_choices (question_id, position, label, correct) "
                + "VALUES (?, ?, ?, ?) RETURNING id", Long.class, questionId, position, label, correct);
    }
}
