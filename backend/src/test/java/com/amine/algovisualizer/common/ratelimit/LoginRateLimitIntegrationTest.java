package com.amine.algovisualizer.common.ratelimit;

import static org.hamcrest.Matchers.greaterThan;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.amine.algovisualizer.support.AbstractIntegrationTest;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.ResultActions;

@TestPropertySource(properties = "app.rate-limit.login.max-attempts=5")
class LoginRateLimitIntegrationTest extends AbstractIntegrationTest {

    @Test
    void sixthLoginAttemptWithinAMinuteGets429WithRetryAfter() throws Exception {
        register("alice@example.com", "alice", DEFAULT_PASSWORD);

        for (int i = 0; i < 4; i++) {
            loginFrom("10.0.0.1", "wrong-password1").andExpect(status().isUnauthorized());
        }
        loginFrom("10.0.0.1", DEFAULT_PASSWORD).andExpect(status().isOk());

        // even with the right password: the limit is checked before the credentials
        loginFrom("10.0.0.1", DEFAULT_PASSWORD)
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.status").value(429))
                .andExpect(jsonPath("$.title").value("Too many requests"))
                .andExpect(jsonPath("$.instance").value("/api/auth/login"))
                .andExpect(jsonPath("$.retryAfterSeconds", greaterThan(0)));

        // other clients and other endpoints are not affected
        loginFrom("10.0.0.2", DEFAULT_PASSWORD).andExpect(status().isOk());
        mockMvc.perform(get("/api/algorithms").with(request -> {
            request.setRemoteAddr("10.0.0.1");
            return request;
        })).andExpect(status().isOk());
    }

    @Test
    void the429ResponseCarriesCorsHeaders() throws Exception {
        for (int i = 0; i < 5; i++) {
            loginFrom("10.0.0.3", "wrong-password1");
        }

        mockMvc.perform(post("/api/auth/login").header("Origin", "http://localhost:4200")
                        .with(request -> {
                            request.setRemoteAddr("10.0.0.3");
                            return request;
                        })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", "alice@example.com", "password", DEFAULT_PASSWORD))))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:4200"))
                .andExpect(header().string("Access-Control-Expose-Headers",
                        org.hamcrest.Matchers.containsString("Retry-After")));
    }

    private ResultActions loginFrom(String ip, String password) throws Exception {
        return mockMvc.perform(post("/api/auth/login")
                .with(request -> {
                    request.setRemoteAddr(ip);
                    return request;
                })
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("email", "alice@example.com", "password", password))));
    }
}
