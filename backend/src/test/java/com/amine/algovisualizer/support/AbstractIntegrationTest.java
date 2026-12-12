package com.amine.algovisualizer.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.amine.algovisualizer.auth.dto.AuthResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.PostgreSQLContainer;

/**
 * Base class of the integration tests: full Spring context, real PostgreSQL 16 in a container,
 * schema created by the real Flyway migrations.
 *
 * <p>The container follows the "singleton container" pattern: it is started once for the whole
 * test run and shared by every test class (and every cached Spring context). Ryuk removes it
 * when the JVM exits.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class AbstractIntegrationTest {

    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    static {
        POSTGRES.start();
    }

    @DynamicPropertySource
    static void datasourceProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected ObjectMapper objectMapper;

    @Autowired
    protected JdbcTemplate jdbcTemplate;

    /**
     * Every test starts from an empty database, except the reference data (algorithms).
     * TRUNCATE ... CASCADE also empties every table that references users or quizzes.
     */
    @BeforeEach
    void cleanDatabase() {
        jdbcTemplate.execute("TRUNCATE users, quizzes RESTART IDENTITY CASCADE");
    }

    // ------------------------------------------------------------------ helpers shared by the tests

    protected static final String DEFAULT_PASSWORD = "password1";

    protected String json(Object body) throws Exception {
        return objectMapper.writeValueAsString(body);
    }

    protected void register(String email, String username, String password) throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", email, "username", username, "password", password))))
                .andExpect(status().isCreated());
    }

    protected AuthResponse login(String email, String password) throws Exception {
        String body = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readValue(body, AuthResponse.class);
    }

    /** Registers {@code <username>@example.com} and returns a fresh token pair. */
    protected AuthResponse registerAndLogin(String username) throws Exception {
        String email = username.toLowerCase() + "@example.com";
        register(email, username, DEFAULT_PASSWORD);
        return login(email, DEFAULT_PASSWORD);
    }

    /** Registers a user and returns the "Authorization" header value. */
    protected String bearerFor(String username) throws Exception {
        return bearer(registerAndLogin(username).accessToken());
    }

    protected static String bearer(String accessToken) {
        return "Bearer " + accessToken;
    }

    protected void makeAdmin(String username) {
        jdbcTemplate.update("UPDATE users SET role = 'ADMIN' WHERE username = ?", username);
    }

    /** Registers a user, promotes it to ADMIN and logs in again (the role is a claim of the access token). */
    protected String adminBearer(String username) throws Exception {
        String email = username.toLowerCase() + "@example.com";
        register(email, username, DEFAULT_PASSWORD);
        makeAdmin(username);
        return bearer(login(email, DEFAULT_PASSWORD).accessToken());
    }
}
