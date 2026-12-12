package com.amine.algovisualizer.admin;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.amine.algovisualizer.auth.dto.AuthResponse;
import com.amine.algovisualizer.support.AbstractIntegrationTest;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class AdminUserIntegrationTest extends AbstractIntegrationTest {

    @Test
    void listsUsersWithEmailsForAdministrators() throws Exception {
        String admin = adminBearer("root");
        registerAndLogin("alice");

        mockMvc.perform(get("/api/admin/users?sort=username,asc").header("Authorization", admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].username").value("alice"))
                .andExpect(jsonPath("$.content[0].email").value("alice@example.com"))
                .andExpect(jsonPath("$.content[0].enabled").value(true))
                .andExpect(jsonPath("$.content[0].passwordHash").doesNotExist())
                .andExpect(jsonPath("$.content[1].role").value("ADMIN"));
        mockMvc.perform(get("/api/admin/users?sort=passwordHash").header("Authorization", admin))
                .andExpect(status().isBadRequest());
    }

    @Test
    void disablingAnAccountBlocksLoginAndRevokesSessions() throws Exception {
        String admin = adminBearer("root");
        AuthResponse alice = registerAndLogin("alice");
        UUID aliceId = userId("alice");

        setEnabled(admin, aliceId, false)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(false));

        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", "alice@example.com", "password", DEFAULT_PASSWORD))))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/auth/refresh").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("refreshToken", alice.refreshToken()))))
                .andExpect(status().isUnauthorized());

        setEnabled(admin, aliceId, true).andExpect(jsonPath("$.enabled").value(true));
        login("alice@example.com", DEFAULT_PASSWORD);
    }

    @Test
    void anAdministratorCannotDisableItself() throws Exception {
        String admin = adminBearer("root");

        setEnabled(admin, userId("root"), false).andExpect(status().isConflict());
    }

    @Test
    void validatesTheRequest() throws Exception {
        String admin = adminBearer("root");

        setEnabled(admin, UUID.randomUUID(), false).andExpect(status().isNotFound());
        mockMvc.perform(patch("/api/admin/users/" + userId("root") + "/enabled").header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("enabled"));
    }

    private org.springframework.test.web.servlet.ResultActions setEnabled(String auth, UUID userId, boolean enabled)
            throws Exception {
        return mockMvc.perform(patch("/api/admin/users/" + userId + "/enabled").header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("enabled", enabled))));
    }

    private UUID userId(String username) {
        return jdbcTemplate.queryForObject("SELECT id FROM users WHERE username = ?", UUID.class, username);
    }
}
