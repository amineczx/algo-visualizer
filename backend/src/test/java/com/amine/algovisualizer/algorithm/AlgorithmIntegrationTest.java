package com.amine.algovisualizer.algorithm;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.amine.algovisualizer.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;

class AlgorithmIntegrationTest extends AbstractIntegrationTest {

    @Test
    void listIsPublicAndOrdered() throws Exception {
        mockMvc.perform(get("/api/algorithms"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("max-age=3600")))
                .andExpect(jsonPath("$", hasSize(6)))
                .andExpect(jsonPath("$[0].code").value("BUBBLE_SORT"))
                .andExpect(jsonPath("$[5].code").value("DIJKSTRA"));
    }

    @Test
    void detailExposesComplexitiesAndStability() throws Exception {
        mockMvc.perform(get("/api/algorithms/QUICK_SORT"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Quick Sort"))
                .andExpect(jsonPath("$.category").value("SORTING"))
                .andExpect(jsonPath("$.timeComplexity.best").value("O(n log n)"))
                .andExpect(jsonPath("$.timeComplexity.average").value("O(n log n)"))
                .andExpect(jsonPath("$.timeComplexity.worst").value("O(n²)"))
                .andExpect(jsonPath("$.spaceComplexity").value("O(log n)"))
                .andExpect(jsonPath("$.stable").value(false));
    }

    @Test
    void codeIsCaseInsensitiveAndStabilityIsOmittedForDijkstra() throws Exception {
        mockMvc.perform(get("/api/algorithms/dijkstra"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("DIJKSTRA"))
                .andExpect(jsonPath("$.category").value("PATHFINDING"))
                .andExpect(jsonPath("$.stable").doesNotExist());
    }

    @Test
    void unknownCodeGives404ProblemDetail() throws Exception {
        mockMvc.perform(get("/api/algorithms/HEAP_SORT"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title").value("Resource not found"))
                .andExpect(jsonPath("$.detail").value("Algorithm 'HEAP_SORT' not found"));
    }
}
