package com.amine.algovisualizer.progress;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.amine.algovisualizer.support.AbstractIntegrationTest;
import com.amine.algovisualizer.support.QuizFixtures;
import com.amine.algovisualizer.support.QuizFixtures.QuizFixture;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.transaction.IllegalTransactionStateException;

class ProgressIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    private ProgressService progressService;

    @Test
    void listsEveryAlgorithmEvenWithoutActivity() throws Exception {
        mockMvc.perform(get("/api/progress/me").header("Authorization", bearerFor("alice")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.algorithms", hasSize(6)))
                .andExpect(jsonPath("$.overallPercentage").value(0))
                .andExpect(jsonPath("$.completedCount").value(0))
                .andExpect(jsonPath("$.totalAlgorithms").value(6))
                .andExpect(jsonPath("$.algorithms[0].runsCount").value(0))
                .andExpect(jsonPath("$.algorithms[0].requiredRuns").value(3))
                .andExpect(jsonPath("$.algorithms[0].passingScore").value(80))
                .andExpect(jsonPath("$.algorithms[0].bestQuizScore").doesNotExist());
    }

    @Test
    void runsAloneGiveAtMostHalfOfTheCompletion() throws Exception {
        String alice = bearerFor("alice");
        for (int i = 0; i < 4; i++) {
            postRun(alice, "BUBBLE_SORT");
        }

        mockMvc.perform(get("/api/progress/me").header("Authorization", alice))
                .andExpect(jsonPath("$.algorithms[0].algorithmCode").value("BUBBLE_SORT"))
                .andExpect(jsonPath("$.algorithms[0].runsCount").value(4))
                .andExpect(jsonPath("$.algorithms[0].completed").value(false))
                .andExpect(jsonPath("$.algorithms[0].completionPercentage").value(50))
                .andExpect(jsonPath("$.algorithms[0].lastActivityAt").isNotEmpty());
    }

    @Test
    void algorithmIsCompletedAfterThreeRunsAndAPassedQuiz() throws Exception {
        String alice = bearerFor("alice");
        QuizFixture quiz = QuizFixtures.create(jdbcTemplate, "BUBBLE_SORT", "Bubble quiz", 5);
        postRun(alice, "BUBBLE_SORT");
        postRun(alice, "BUBBLE_SORT");

        // 4/5 = 80 %: passed, but only 2 runs so far
        submit(alice, quiz, 4).andExpect(jsonPath("$.passed").value(true))
                .andExpect(jsonPath("$.progress.completed").value(false))
                .andExpect(jsonPath("$.progress.completionPercentage").value(83));

        postRun(alice, "BUBBLE_SORT");

        mockMvc.perform(get("/api/progress/me").header("Authorization", alice))
                .andExpect(jsonPath("$.algorithms[0].completed").value(true))
                .andExpect(jsonPath("$.algorithms[0].completionPercentage").value(100))
                .andExpect(jsonPath("$.algorithms[0].bestQuizScore").value(80))
                .andExpect(jsonPath("$.completedCount").value(1))
                .andExpect(jsonPath("$.overallPercentage").value(16));
    }

    @Test
    void quizBelow80PercentDoesNotComplete() throws Exception {
        String alice = bearerFor("alice");
        QuizFixture quiz = QuizFixtures.create(jdbcTemplate, "QUICK_SORT", "Quick quiz", 4);
        for (int i = 0; i < 3; i++) {
            postRun(alice, "QUICK_SORT");
        }

        submit(alice, quiz, 3) // 75 %
                .andExpect(jsonPath("$.passed").value(false))
                .andExpect(jsonPath("$.progress.completed").value(false));
        submit(alice, quiz, 4) // 100 %
                .andExpect(jsonPath("$.progress.completed").value(true));
    }

    @Test
    void bestQuizScoreNeverDecreases() throws Exception {
        String alice = bearerFor("alice");
        QuizFixture quiz = QuizFixtures.create(jdbcTemplate, "MERGE_SORT", "Merge quiz", 2);

        submit(alice, quiz, 2).andExpect(jsonPath("$.progress.bestQuizScore").value(100));
        submit(alice, quiz, 0).andExpect(jsonPath("$.progress.bestQuizScore").value(100));
    }

    @Test
    void anonymousRunsDoNotCreateProgress() throws Exception {
        postRun(null, "BUBBLE_SORT");

        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM user_progress", Integer.class)).isZero();
    }

    @Test
    void progressCanOnlyBeUpdatedInsideTheCallerTransaction() {
        assertThatThrownBy(() -> progressService.recordRun(UUID.randomUUID(), 1L))
                .isInstanceOf(IllegalTransactionStateException.class);
    }

    @Test
    void concurrentRunsNeverLoseAnIncrement() throws Exception {
        String alice = bearerFor("alice");
        int threads = 8;
        ExecutorService executor = Executors.newFixedThreadPool(threads);
        try {
            List<Callable<Integer>> tasks = new ArrayList<>();
            for (int i = 0; i < threads; i++) {
                tasks.add(() -> mockMvc.perform(post("/api/runs").header("Authorization", alice)
                                .contentType(MediaType.APPLICATION_JSON).content(runBody("INSERTION_SORT")))
                        .andReturn().getResponse().getStatus());
            }
            for (Future<Integer> result : executor.invokeAll(tasks)) {
                assertThat(result.get()).isEqualTo(201);
            }
        } finally {
            executor.shutdown();
        }

        assertThat(jdbcTemplate.queryForObject(
                "SELECT runs_count FROM user_progress p JOIN algorithms a ON a.id = p.algorithm_id "
                        + "WHERE a.code = 'INSERTION_SORT'", Integer.class)).isEqualTo(threads);
    }

    private void postRun(String auth, String algorithm) throws Exception {
        var request = post("/api/runs").contentType(MediaType.APPLICATION_JSON).content(runBody(algorithm));
        if (auth != null) {
            request.header("Authorization", auth);
        }
        mockMvc.perform(request).andExpect(status().isCreated());
    }

    private String runBody(String algorithm) throws Exception {
        return json(Map.of("algorithmCode", algorithm, "inputSize", 10, "comparisons", 40, "swaps", 20,
                "durationMs", 100));
    }

    /** Submits the quiz with the first {@code correctAnswers} questions answered correctly, the others wrong. */
    private org.springframework.test.web.servlet.ResultActions submit(String auth, QuizFixture quiz, int correctAnswers)
            throws Exception {
        List<Map<String, Object>> answers = new ArrayList<>();
        for (int i = 0; i < quiz.questions().size(); i++) {
            QuizFixtures.QuestionFixture q = quiz.question(i);
            answers.add(Map.of("questionId", q.questionId(),
                    "choiceId", i < correctAnswers ? q.correctChoiceId() : q.wrongChoiceId()));
        }
        return mockMvc.perform(post("/api/quizzes/" + quiz.quizId() + "/attempts").header("Authorization", auth)
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("answers", answers))))
                .andExpect(status().isCreated());
    }
}
