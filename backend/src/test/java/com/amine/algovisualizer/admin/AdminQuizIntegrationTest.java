package com.amine.algovisualizer.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.amine.algovisualizer.support.AbstractIntegrationTest;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class AdminQuizIntegrationTest extends AbstractIntegrationTest {

    private String admin;

    @BeforeEach
    void setUp() throws Exception {
        admin = adminBearer("root");
    }

    @Test
    void adminEndpointsAreReservedToAdministrators() throws Exception {
        mockMvc.perform(get("/api/admin/quizzes")).andExpect(status().isUnauthorized());
        String user = bearerFor("alice");
        mockMvc.perform(get("/api/admin/quizzes").header("Authorization", user)).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/quizzes").header("Authorization", user)
                        .contentType(MediaType.APPLICATION_JSON).content(json(quiz("BUBBLE_SORT", "Hack"))))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/users").header("Authorization", user)).andExpect(status().isForbidden());
    }

    @Test
    void createsAQuizWithQuestionsAndExposesItPubliclyWithoutAnswers() throws Exception {
        long quizId = createQuiz("BUBBLE_SORT", "  Bubble basics  ");

        perform(post("/api/admin/quizzes/" + quizId + "/questions"), question("Worst case?", 1,
                "O(n)", "O(n²)", "O(log n)"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.position").value(1))
                .andExpect(jsonPath("$.type").value("COMPLEXITY"))
                .andExpect(jsonPath("$.choices", hasSize(3)))
                .andExpect(jsonPath("$.choices[1].correct").value(true))
                .andExpect(jsonPath("$.choices[0].correct").value(false));
        perform(post("/api/admin/quizzes/" + quizId + "/questions"), question("Stable?", 0, "Yes", "No"))
                .andExpect(jsonPath("$.position").value(2));

        perform(get("/api/admin/quizzes/" + quizId), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Bubble basics"))
                .andExpect(jsonPath("$.questions", hasSize(2)))
                .andExpect(jsonPath("$.questions[0].explanation").value("Because."));
        mockMvc.perform(get("/api/quizzes/" + quizId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questionCount").value(2))
                .andExpect(jsonPath("$.questions[0].choices[0].correct").doesNotExist());
    }

    @Test
    void validatesQuizAndQuestionPayloads() throws Exception {
        perform(post("/api/admin/quizzes"), Map.of("algorithmCode", "BOGO_SORT", "title", ""))
                .andExpect(status().isBadRequest());
        long quizId = createQuiz("BUBBLE_SORT", "Quiz");

        perform(post("/api/admin/quizzes/" + quizId + "/questions"), question("Two correct?", -1, "A", "B"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("choices"));
        perform(post("/api/admin/quizzes/" + quizId + "/questions"), question("One choice", 0, "A"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("choices"));
        perform(post("/api/admin/quizzes/" + quizId + "/questions"),
                question("Too many", 0, "A", "B", "C", "D", "E", "F", "G"))
                .andExpect(status().isBadRequest());
        perform(post("/api/admin/quizzes/999/questions"), question("No quiz", 0, "A", "B"))
                .andExpect(status().isNotFound());
    }

    @Test
    void updatesAQuizAndReplacesAQuestion() throws Exception {
        long quizId = createQuiz("BUBBLE_SORT", "Old title");
        long questionId = addQuestion(quizId, question("Old prompt", 0, "A", "B", "C"));

        perform(put("/api/admin/quizzes/" + quizId), quiz("QUICK_SORT", "New title"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.algorithmCode").value("QUICK_SORT"))
                .andExpect(jsonPath("$.title").value("New title"));

        // the new correct choice is inserted while the old one is being removed: no unique index conflict
        perform(put("/api/admin/questions/" + questionId), question("New prompt", 0, "X", "Y"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.prompt").value("New prompt"))
                .andExpect(jsonPath("$.choices", hasSize(2)))
                .andExpect(jsonPath("$.choices[0].label").value("X"))
                .andExpect(jsonPath("$.choices[0].correct").value(true));
        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM quiz_choices", Integer.class)).isEqualTo(2);
    }

    @Test
    void movesTheCorrectAnswerBetweenChoices() throws Exception {
        long quizId = createQuiz("BUBBLE_SORT", "Quiz");
        long questionId = addQuestion(quizId, question("Q", 0, "A", "B", "C"));
        JsonNode choices = adminQuiz(quizId).at("/questions/0/choices");
        long a = choices.get(0).get("id").asLong();
        long c = choices.get(2).get("id").asLong();

        perform(put("/api/admin/choices/" + c), Map.of("label", "C (now right)", "correct", true))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.choices[0].correct").value(false))
                .andExpect(jsonPath("$.choices[2].correct").value(true))
                .andExpect(jsonPath("$.choices[2].label").value("C (now right)"));

        perform(put("/api/admin/choices/" + c), Map.of("label", "C", "correct", false))
                .andExpect(status().isConflict());
        perform(delete("/api/admin/choices/" + c), null).andExpect(status().isConflict());

        perform(post("/api/admin/questions/" + questionId + "/choices"), Map.of("label", "D", "correct", true))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.choices", hasSize(4)))
                .andExpect(jsonPath("$.choices[3].position").value(4))
                .andExpect(jsonPath("$.choices[3].correct").value(true))
                .andExpect(jsonPath("$.choices[2].correct").value(false));

        perform(delete("/api/admin/choices/" + a), null).andExpect(status().isNoContent());
        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM quiz_choices WHERE correct", Integer.class))
                .isEqualTo(1);
    }

    @Test
    void keepsBetweenTwoAndSixChoices() throws Exception {
        long quizId = createQuiz("BUBBLE_SORT", "Quiz");
        long questionId = addQuestion(quizId, question("Q", 0, "A", "B"));
        long wrong = adminQuiz(quizId).at("/questions/0/choices/1/id").asLong();

        perform(delete("/api/admin/choices/" + wrong), null).andExpect(status().isConflict());

        for (String label : List.of("C", "D", "E", "F")) {
            perform(post("/api/admin/questions/" + questionId + "/choices"), Map.of("label", label))
                    .andExpect(status().isCreated());
        }
        perform(post("/api/admin/questions/" + questionId + "/choices"), Map.of("label", "G"))
                .andExpect(status().isConflict());
    }

    @Test
    void deletingQuestionsAndQuizzesCascades() throws Exception {
        long quizId = createQuiz("BUBBLE_SORT", "Quiz");
        long first = addQuestion(quizId, question("Q1", 0, "A", "B"));
        addQuestion(quizId, question("Q2", 0, "A", "B"));

        perform(delete("/api/admin/questions/" + first), null).andExpect(status().isNoContent());
        perform(get("/api/admin/quizzes/" + quizId), null).andExpect(jsonPath("$.questions", hasSize(1)));

        perform(delete("/api/admin/quizzes/" + quizId), null).andExpect(status().isNoContent());
        perform(get("/api/admin/quizzes/" + quizId), null).andExpect(status().isNotFound());
        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM quiz_choices", Integer.class)).isZero();
        perform(delete("/api/admin/questions/" + first), null).andExpect(status().isNotFound());
    }

    @Test
    void listsQuizzesWithPagination() throws Exception {
        createQuiz("BUBBLE_SORT", "B");
        createQuiz("DIJKSTRA", "A");

        perform(get("/api/admin/quizzes?sort=title,asc&size=1"), null)
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].title").value("A"));
        perform(get("/api/admin/quizzes?sort=algorithm.id"), null).andExpect(status().isBadRequest());
    }

    // ------------------------------------------------------------------ helpers

    private static Map<String, Object> quiz(String algorithm, String title) {
        return Map.of("algorithmCode", algorithm, "title", title, "description", "Description");
    }

    /** correctIndex = index of the correct choice; -1 marks every choice correct. */
    private static Map<String, Object> question(String prompt, int correctIndex, String... labels) {
        List<Map<String, Object>> choices = new java.util.ArrayList<>();
        for (int i = 0; i < labels.length; i++) {
            choices.add(Map.of("label", labels[i], "correct", correctIndex == -1 || i == correctIndex));
        }
        return Map.of("type", "COMPLEXITY", "prompt", prompt, "explanation", "Because.", "choices", choices);
    }

    private long createQuiz(String algorithm, String title) throws Exception {
        String body = perform(post("/api/admin/quizzes"), quiz(algorithm, title))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body).get("id").asLong();
    }

    private long addQuestion(long quizId, Map<String, Object> question) throws Exception {
        String body = perform(post("/api/admin/quizzes/" + quizId + "/questions"), question)
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body).get("id").asLong();
    }

    private JsonNode adminQuiz(long quizId) throws Exception {
        return objectMapper.readTree(perform(get("/api/admin/quizzes/" + quizId), null)
                .andReturn().getResponse().getContentAsString());
    }

    private ResultActions perform(MockHttpServletRequestBuilder request, Object body) throws Exception {
        request.header("Authorization", admin);
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(json(body));
        }
        return mockMvc.perform(request);
    }
}
