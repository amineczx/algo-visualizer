package com.amine.algovisualizer.run;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.amine.algovisualizer.support.AbstractIntegrationTest;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class RunIntegrationTest extends AbstractIntegrationTest {

    @Test
    void anonymousVisitorCanRecordARun() throws Exception {
        postRun(null, sortingRun("BUBBLE_SORT", 10, 45, 20))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.algorithmCode").value("BUBBLE_SORT"))
                .andExpect(jsonPath("$.comparisons").value(45))
                .andExpect(jsonPath("$.swaps").value(20))
                .andExpect(jsonPath("$.createdAt").isNotEmpty());

        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM runs WHERE user_id IS NULL", Integer.class))
                .isEqualTo(1);
    }

    @Test
    void runOfAnAuthenticatedUserIsLinkedToTheAccount() throws Exception {
        String alice = bearerFor("alice");

        postRun(alice, sortingRun("QUICK_SORT", 10, 30, 12)).andExpect(status().isCreated());

        assertThat(jdbcTemplate.queryForObject(
                "SELECT u.username FROM runs r JOIN users u ON u.id = r.user_id", String.class)).isEqualTo("alice");
    }

    @Test
    void invalidTokenIsRejectedEvenOnThisPublicEndpoint() throws Exception {
        // a client sending a broken token must know it, rather than silently recording an anonymous run
        postRun("Bearer broken.token.value", sortingRun("BUBBLE_SORT", 10, 45, 20))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void recordsAPathfindingRunWithoutPath() throws Exception {
        Map<String, Object> run = new HashMap<>(Map.of("algorithmCode", "DIJKSTRA", "inputSize", 100,
                "comparisons", 150, "visitedNodes", 60, "durationMs", 300));

        postRun(null, run)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.visitedNodes").value(60))
                .andExpect(jsonPath("$.pathLength").doesNotExist())
                .andExpect(jsonPath("$.swaps").doesNotExist());
    }

    @Test
    void rejectsMetricsInconsistentWithTheCategory() throws Exception {
        Map<String, Object> run = sortingRun("MERGE_SORT", 10, 30, 12);
        run.put("visitedNodes", 5);

        postRun(null, run)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("visitedNodes"));
    }

    @Test
    void rejectsNegativeValuesAndMissingFields() throws Exception {
        postRun(null, Map.of("algorithmCode", "BUBBLE_SORT", "inputSize", 10, "comparisons", -1))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors", hasSize(2))); // comparisons < 0, durationMs missing
    }

    @Test
    void canReplayAPublicScenarioOfAnotherUserWithAnotherAlgorithm() throws Exception {
        long scenarioId = createScenario(bearerFor("alice"), true);
        Map<String, Object> run = sortingRun("INSERTION_SORT", 6, 10, 8);
        run.put("scenarioId", scenarioId);

        postRun(bearerFor("bob"), run)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.scenarioId").value(scenarioId));
    }

    @Test
    void cannotUseAPrivateScenarioOfAnotherUser() throws Exception {
        long scenarioId = createScenario(bearerFor("alice"), false);
        Map<String, Object> run = sortingRun("BUBBLE_SORT", 6, 10, 8);
        run.put("scenarioId", scenarioId);

        postRun(bearerFor("bob"), run)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("scenarioId"));
        postRun(null, run).andExpect(status().isBadRequest());
    }

    @Test
    void inputSizeMustMatchTheScenario() throws Exception {
        String alice = bearerFor("alice");
        long scenarioId = createScenario(alice, false);
        Map<String, Object> run = sortingRun("BUBBLE_SORT", 7, 10, 8);
        run.put("scenarioId", scenarioId);

        postRun(alice, run)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].message").value("must match the size of the scenario (6)"));
    }

    @Test
    void historyContainsOnlyMyRunsMostRecentFirst() throws Exception {
        String alice = bearerFor("alice");
        String bob = bearerFor("bob");
        postRun(alice, sortingRun("BUBBLE_SORT", 10, 45, 20)).andExpect(status().isCreated());
        postRun(alice, sortingRun("QUICK_SORT", 10, 30, 12)).andExpect(status().isCreated());
        postRun(bob, sortingRun("MERGE_SORT", 10, 25, 10)).andExpect(status().isCreated());
        postRun(null, sortingRun("MERGE_SORT", 10, 25, 10)).andExpect(status().isCreated());

        mockMvc.perform(get("/api/runs/me").header("Authorization", alice))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].algorithmCode").value("QUICK_SORT"))
                .andExpect(jsonPath("$.content[1].algorithmCode").value("BUBBLE_SORT"));
    }

    @Test
    void historyRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/runs/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void deletingTheScenarioKeepsTheRun() throws Exception {
        String alice = bearerFor("alice");
        long scenarioId = createScenario(alice, false);
        Map<String, Object> run = sortingRun("BUBBLE_SORT", 6, 10, 8);
        run.put("scenarioId", scenarioId);
        postRun(alice, run).andExpect(status().isCreated());

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                .delete("/api/scenarios/" + scenarioId).header("Authorization", alice)).andExpect(status().isNoContent());

        mockMvc.perform(get("/api/runs/me").header("Authorization", alice))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].scenarioId").doesNotExist());
    }

    private static Map<String, Object> sortingRun(String algorithm, int size, long comparisons, long swaps) {
        return new HashMap<>(Map.of("algorithmCode", algorithm, "inputSize", size, "comparisons", comparisons,
                "swaps", swaps, "durationMs", 120));
    }

    private ResultActions postRun(String auth, Map<String, Object> body) throws Exception {
        var request = post("/api/runs").contentType(MediaType.APPLICATION_JSON).content(json(body));
        if (auth != null) {
            request.header("Authorization", auth);
        }
        return mockMvc.perform(request);
    }

    /** Creates a 6-element array scenario for BUBBLE_SORT. */
    private long createScenario(String auth, boolean isPublic) throws Exception {
        String response = mockMvc.perform(post("/api/scenarios").header("Authorization", auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("algorithmCode", "BUBBLE_SORT", "title", "Six values", "inputType", "ARRAY",
                                "inputData", List.of(6, 5, 4, 3, 2, 1), "isPublic", isPublic))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("id").asLong();
    }
}
