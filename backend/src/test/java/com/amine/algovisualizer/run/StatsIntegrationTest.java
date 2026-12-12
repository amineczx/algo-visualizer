package com.amine.algovisualizer.run;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.amine.algovisualizer.support.AbstractIntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class StatsIntegrationTest extends AbstractIntegrationTest {

    @BeforeEach
    void insertRuns() {
        // bubble sort: two runs in 1-25, one in 101-200
        insertRun("BUBBLE_SORT", 10, 45, 20L, null, null, 100);
        insertRun("BUBBLE_SORT", 20, 190, 80L, null, null, 300);
        insertRun("BUBBLE_SORT", 150, 11000, 5000L, null, null, 2000);
        // dijkstra: one run, no swaps, one without path
        insertRun("DIJKSTRA", 400, 900, null, 250, 40, 500);
        insertRun("DIJKSTRA", 450, 1000, null, 300, null, 700);
    }

    @Test
    void averagesArePerAlgorithmAndSizeRange() throws Exception {
        mockMvc.perform(get("/api/stats/algorithms"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].algorithmCode").value("BUBBLE_SORT"))
                .andExpect(jsonPath("$[0].totalRuns").value(3))
                .andExpect(jsonPath("$[0].sizeRanges", hasSize(2)))
                .andExpect(jsonPath("$[0].sizeRanges[0].range").value("1-25"))
                .andExpect(jsonPath("$[0].sizeRanges[0].runsCount").value(2))
                .andExpect(jsonPath("$[0].sizeRanges[0].avgComparisons").value(117.5))
                .andExpect(jsonPath("$[0].sizeRanges[0].avgSwaps").value(50.0))
                .andExpect(jsonPath("$[0].sizeRanges[0].avgDurationMs").value(200.0))
                .andExpect(jsonPath("$[0].sizeRanges[0].avgVisitedNodes").doesNotExist())
                .andExpect(jsonPath("$[0].sizeRanges[1].range").value("101-200"))
                .andExpect(jsonPath("$[0].sizeRanges[1].minSize").value(101))
                .andExpect(jsonPath("$[0].sizeRanges[1].maxSize").value(200))
                .andExpect(jsonPath("$[1].algorithmCode").value("DIJKSTRA"))
                .andExpect(jsonPath("$[1].sizeRanges[0].range").value("201-500"))
                .andExpect(jsonPath("$[1].sizeRanges[0].avgVisitedNodes").value(275.0))
                // AVG ignores NULL: only the run that found a path counts
                .andExpect(jsonPath("$[1].sizeRanges[0].avgPathLength").value(40.0))
                .andExpect(jsonPath("$[1].sizeRanges[0].avgSwaps").doesNotExist());
    }

    @Test
    void canBeFilteredByAlgorithm() throws Exception {
        mockMvc.perform(get("/api/stats/algorithms?algorithm=DIJKSTRA"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].algorithmCode").value("DIJKSTRA"))
                .andExpect(jsonPath("$[0].totalRuns").value(2));
    }

    @Test
    void algorithmWithoutRunsGivesAnEmptyList() throws Exception {
        mockMvc.perform(get("/api/stats/algorithms?algorithm=QUICK_SORT"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    private void insertRun(String code, int size, long comparisons, Long swaps, Integer visited, Integer path,
                           long durationMs) {
        jdbcTemplate.update("INSERT INTO runs (algorithm_id, input_size, comparisons, swaps, visited_nodes, path_length, "
                        + "duration_ms) SELECT id, ?, ?, ?, ?, ?, ? FROM algorithms WHERE code = ?",
                size, comparisons, swaps, visited, path, durationMs, code);
    }
}
