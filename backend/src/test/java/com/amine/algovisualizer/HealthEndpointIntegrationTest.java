package com.amine.algovisualizer;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.amine.algovisualizer.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;

class HealthEndpointIntegrationTest extends AbstractIntegrationTest {

    @Test
    void healthIsPublicAndUp() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                // details (database, disk...) are not exposed
                .andExpect(jsonPath("$.components").doesNotExist());
    }

    @Test
    void infoIsPublic() throws Exception {
        mockMvc.perform(get("/actuator/info"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.app.name").value("Algo Visualizer API"));
    }

    @Test
    void otherActuatorEndpointsAreNotExposed() throws Exception {
        // not exposed: the request falls through to the secured API and is rejected
        mockMvc.perform(get("/actuator/env")).andExpect(status().is4xxClientError());
        mockMvc.perform(get("/actuator/beans")).andExpect(status().is4xxClientError());
    }
}
