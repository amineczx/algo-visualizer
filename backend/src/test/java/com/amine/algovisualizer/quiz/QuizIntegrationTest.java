package com.amine.algovisualizer.quiz;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.amine.algovisualizer.support.AbstractIntegrationTest;
import com.amine.algovisualizer.support.QuizFixtures;
import com.amine.algovisualizer.support.QuizFixtures.QuizFixture;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class QuizIntegrationTest extends AbstractIntegrationTest {

    @Test
    void listIsPublicAndHidesCorrectAnswersAndExplanations() throws Exception {
        QuizFixtures.create(jdbcTemplate, "BUBBLE_SORT", "Bubble quiz", 2);
        QuizFixtures.create(jdbcTemplate, "DIJKSTRA", "Dijkstra quiz", 1);

        String body = mockMvc.perform(get("/api/quizzes?algorithm=BUBBLE_SORT"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Bubble quiz"))
                .andExpect(jsonPath("$.content[0].algorithmCode").value("BUBBLE_SORT"))
                .andExpect(jsonPath("$.content[0].questionCount").value(2))
                .andExpect(jsonPath("$.content[0].questions[0].type").value("COMPLEXITY"))
                .andExpect(jsonPath("$.content[0].questions[0].choices", hasSize(3)))
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain("correct").doesNotContain("explanation").doesNotContain("Explanation 1");
        mockMvc.perform(get("/api/quizzes")).andExpect(jsonPath("$.totalElements").value(2));
    }

    @Test
    void getUnknownQuizGives404() throws Exception {
        mockMvc.perform(get("/api/quizzes/999")).andExpect(status().isNotFound());
    }

    @Test
    void submitIsCorrectedByTheServer() throws Exception {
        QuizFixture quiz = QuizFixtures.create(jdbcTemplate, "BUBBLE_SORT", "Bubble quiz", 3);
        String alice = bearerFor("alice");

        submit(alice, quiz.quizId(), List.of(
                answer(quiz.question(0).questionId(), quiz.question(0).correctChoiceId()),
                answer(quiz.question(1).questionId(), quiz.question(1).wrongChoiceId()),
                answer(quiz.question(2).questionId(), quiz.question(2).correctChoiceId())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.score").value(2))
                .andExpect(jsonPath("$.maxScore").value(3))
                .andExpect(jsonPath("$.percentage").value(66))
                .andExpect(jsonPath("$.passed").value(false))
                .andExpect(jsonPath("$.results", hasSize(3)))
                .andExpect(jsonPath("$.results[1].correct").value(false))
                .andExpect(jsonPath("$.results[1].selectedChoiceId").value(quiz.question(1).wrongChoiceId()))
                .andExpect(jsonPath("$.results[1].correctChoiceId").value(quiz.question(1).correctChoiceId()))
                .andExpect(jsonPath("$.results[1].explanation").value("Explanation 2"))
                .andExpect(jsonPath("$.progress.algorithmCode").value("BUBBLE_SORT"))
                .andExpect(jsonPath("$.progress.bestQuizScore").value(66));

        String answers = jdbcTemplate.queryForObject("SELECT answers::text FROM quiz_attempts", String.class);
        assertThat(answers).contains("\"correct\": false");
    }

    @Test
    void unansweredQuestionsCountAsWrong() throws Exception {
        QuizFixture quiz = QuizFixtures.create(jdbcTemplate, "BUBBLE_SORT", "Bubble quiz", 2);

        submit(bearerFor("alice"), quiz.quizId(),
                List.of(answer(quiz.question(0).questionId(), quiz.question(0).correctChoiceId())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.score").value(1))
                .andExpect(jsonPath("$.percentage").value(50))
                .andExpect(jsonPath("$.results[1].selectedChoiceId").doesNotExist());
    }

    @Test
    void rejectsInconsistentAnswers() throws Exception {
        QuizFixture quiz = QuizFixtures.create(jdbcTemplate, "BUBBLE_SORT", "Bubble quiz", 2);
        QuizFixture other = QuizFixtures.create(jdbcTemplate, "BUBBLE_SORT", "Other quiz", 1);
        long q0 = quiz.question(0).questionId();

        submit(bearerFor("alice"), quiz.quizId(), List.of(
                answer(q0, quiz.question(0).correctChoiceId()),
                answer(q0, quiz.question(0).wrongChoiceId()),
                answer(quiz.question(1).questionId(), quiz.question(0).correctChoiceId()),
                answer(other.question(0).questionId(), other.question(0).correctChoiceId())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors", hasSize(3)))
                .andExpect(jsonPath("$.errors[0].field").value("answers[1].questionId"))
                .andExpect(jsonPath("$.errors[1].field").value("answers[2].choiceId"))
                .andExpect(jsonPath("$.errors[2].field").value("answers[3].questionId"));
        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM quiz_attempts", Integer.class)).isZero();
    }

    @Test
    void rejectsAnEmptyAnswerList() throws Exception {
        QuizFixture quiz = QuizFixtures.create(jdbcTemplate, "BUBBLE_SORT", "Bubble quiz", 1);

        submit(bearerFor("alice"), quiz.quizId(), List.of())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("answers"));
    }

    @Test
    void quizWithoutQuestionsCannotBeAttempted() throws Exception {
        QuizFixture empty = QuizFixtures.create(jdbcTemplate, "BUBBLE_SORT", "Empty quiz", 0);

        submit(bearerFor("alice"), empty.quizId(), List.of(answer(1, 1))).andExpect(status().isConflict());
    }

    @Test
    void submittingRequiresAuthentication() throws Exception {
        QuizFixture quiz = QuizFixtures.create(jdbcTemplate, "BUBBLE_SORT", "Bubble quiz", 1);

        submit(null, quiz.quizId(), List.of(answer(quiz.question(0).questionId(), quiz.question(0).correctChoiceId())))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/quizzes/attempts/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void historyListsMyAttemptsMostRecentFirst() throws Exception {
        QuizFixture first = QuizFixtures.create(jdbcTemplate, "BUBBLE_SORT", "First quiz", 1);
        QuizFixture second = QuizFixtures.create(jdbcTemplate, "QUICK_SORT", "Second quiz", 1);
        String alice = bearerFor("alice");
        String bob = bearerFor("bob");
        submitAllCorrect(alice, first);
        submitAllCorrect(alice, second);
        submitAllCorrect(bob, first);

        mockMvc.perform(get("/api/quizzes/attempts/me").header("Authorization", alice))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].quizTitle").value("Second quiz"))
                .andExpect(jsonPath("$.content[0].algorithmCode").value("QUICK_SORT"))
                .andExpect(jsonPath("$.content[0].percentage").value(100))
                .andExpect(jsonPath("$.content[0].passed").value(true))
                .andExpect(content().string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("bob"))));
    }

    private void submitAllCorrect(String auth, QuizFixture quiz) throws Exception {
        List<Map<String, Object>> answers = new ArrayList<>();
        quiz.questions().forEach(q -> answers.add(answer(q.questionId(), q.correctChoiceId())));
        submit(auth, quiz.quizId(), answers).andExpect(status().isCreated());
    }

    private static Map<String, Object> answer(long questionId, long choiceId) {
        return Map.of("questionId", questionId, "choiceId", choiceId);
    }

    private ResultActions submit(String auth, long quizId, List<Map<String, Object>> answers) throws Exception {
        var request = post("/api/quizzes/" + quizId + "/attempts").contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("answers", answers)));
        if (auth != null) {
            request.header("Authorization", auth);
        }
        return mockMvc.perform(request);
    }
}
