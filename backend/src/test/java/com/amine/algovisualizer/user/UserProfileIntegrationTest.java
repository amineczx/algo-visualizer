package com.amine.algovisualizer.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.amine.algovisualizer.auth.dto.AuthResponse;
import com.amine.algovisualizer.support.AbstractIntegrationTest;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class UserProfileIntegrationTest extends AbstractIntegrationTest {

    @Test
    void updatesTheUsername() throws Exception {
        String auth = bearerFor("alice");

        patchProfile(auth, "alice_v2")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("alice_v2"));
        mockMvc.perform(get("/api/auth/me").header("Authorization", auth))
                .andExpect(jsonPath("$.username").value("alice_v2"));
    }

    @Test
    void canChangeTheCaseOfItsOwnUsername() throws Exception {
        String auth = bearerFor("alice");

        patchProfile(auth, "Alice").andExpect(status().isOk()).andExpect(jsonPath("$.username").value("Alice"));
    }

    @Test
    void rejectsAUsernameTakenByAnotherUser() throws Exception {
        bearerFor("bob");
        String auth = bearerFor("alice");

        patchProfile(auth, "BOB").andExpect(status().isConflict());
    }

    @Test
    void rejectsAnInvalidUsername() throws Exception {
        patchProfile(bearerFor("alice"), "no spaces allowed")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("username"));
    }

    @Test
    void requiresAuthentication() throws Exception {
        mockMvc.perform(patch("/api/users/me").contentType(MediaType.APPLICATION_JSON).content("{\"username\":\"x_y\"}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/api/users/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void changesThePasswordAndRevokesEveryRefreshToken() throws Exception {
        AuthResponse session1 = registerAndLogin("alice");
        AuthResponse session2 = login("alice@example.com", DEFAULT_PASSWORD);

        changePassword(session1.accessToken(), DEFAULT_PASSWORD, "newpassword2").andExpect(status().isNoContent());

        // old sessions cannot be refreshed anymore
        postRefresh(session1.refreshToken()).andExpect(status().isUnauthorized());
        postRefresh(session2.refreshToken()).andExpect(status().isUnauthorized());
        // only the new password works
        postLogin("alice@example.com", DEFAULT_PASSWORD).andExpect(status().isUnauthorized());
        postLogin("alice@example.com", "newpassword2").andExpect(status().isOk());
    }

    @Test
    void rejectsAWrongCurrentPassword() throws Exception {
        AuthResponse session = registerAndLogin("alice");

        changePassword(session.accessToken(), "wrongpassword1", "newpassword2")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("currentPassword"))
                .andExpect(jsonPath("$.errors[0].message").value("is incorrect"));
        // nothing was revoked
        postRefresh(session.refreshToken()).andExpect(status().isOk());
    }

    @Test
    void rejectsAWeakNewPassword() throws Exception {
        AuthResponse session = registerAndLogin("alice");

        changePassword(session.accessToken(), DEFAULT_PASSWORD, "nodigits")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("newPassword"));
    }

    @Test
    void deletesTheAccountAndItsData() throws Exception {
        AuthResponse session = registerAndLogin("alice");
        String auth = bearer(session.accessToken());

        mockMvc.perform(delete("/api/users/me").header("Authorization", auth)).andExpect(status().isNoContent());

        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM users", Integer.class)).isZero();
        assertThat(jdbcTemplate.queryForObject("SELECT count(*) FROM refresh_tokens", Integer.class)).isZero();
        postLogin("alice@example.com", DEFAULT_PASSWORD).andExpect(status().isUnauthorized());
        // the access token is still cryptographically valid, but the account is gone
        mockMvc.perform(get("/api/auth/me").header("Authorization", auth)).andExpect(status().isNotFound());
        // the email can be reused
        register("alice@example.com", "alice", DEFAULT_PASSWORD);
    }

    private ResultActions patchProfile(String auth, String username) throws Exception {
        return mockMvc.perform(patch("/api/users/me").header("Authorization", auth)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("username", username))));
    }

    private ResultActions changePassword(String accessToken, String current, String next) throws Exception {
        return mockMvc.perform(put("/api/users/me/password").header("Authorization", bearer(accessToken))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("currentPassword", current, "newPassword", next))));
    }

    private ResultActions postRefresh(String refreshToken) throws Exception {
        return mockMvc.perform(post("/api/auth/refresh").contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("refreshToken", refreshToken))));
    }

    private ResultActions postLogin(String email, String password) throws Exception {
        return mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("email", email, "password", password))));
    }
}
