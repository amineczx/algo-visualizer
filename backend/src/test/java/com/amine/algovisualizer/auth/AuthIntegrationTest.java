package com.amine.algovisualizer.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.amine.algovisualizer.auth.dto.AuthResponse;
import com.amine.algovisualizer.support.AbstractIntegrationTest;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.test.web.servlet.ResultActions;

class AuthIntegrationTest extends AbstractIntegrationTest {

    @Autowired
    private JwtEncoder jwtEncoder;

    @Nested
    class Register {

        @Test
        void createsAccountWithHashedPassword() throws Exception {
            mockMvc.perform(post("/api/auth/register")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of("email", "Alice@Example.com", "username", "alice",
                                    "password", "password1"))))
                    .andExpect(status().isCreated())
                    .andExpect(header().string("Location", "/api/auth/me"))
                    .andExpect(jsonPath("$.email").value("alice@example.com"))
                    .andExpect(jsonPath("$.username").value("alice"))
                    .andExpect(jsonPath("$.role").value("USER"))
                    .andExpect(jsonPath("$.createdAt").isNotEmpty())
                    .andExpect(jsonPath("$.password").doesNotExist())
                    .andExpect(jsonPath("$.passwordHash").doesNotExist());

            String hash = jdbcTemplate.queryForObject(
                    "SELECT password_hash FROM users WHERE email = 'alice@example.com'", String.class);
            assertThat(hash).startsWith("$2a$").isNotEqualTo("password1");
        }

        @Test
        void rejectsDuplicateEmailWith409() throws Exception {
            register("alice@example.com", "alice", DEFAULT_PASSWORD);

            postRegister("ALICE@example.com", "alice2", DEFAULT_PASSWORD)
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.title").value("Conflict"))
                    .andExpect(jsonPath("$.detail").value("This email is already registered"));
        }

        @Test
        void rejectsDuplicateUsernameIgnoringCaseWith409() throws Exception {
            register("alice@example.com", "alice", DEFAULT_PASSWORD);

            postRegister("other@example.com", "ALICE", DEFAULT_PASSWORD)
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.detail").value("This username is already taken"));
        }

        @Test
        void rejectsInvalidFieldsWithTheListOfErrors() throws Exception {
            postRegister("not-an-email", "a!", "short")
                    .andExpect(status().isBadRequest())
                    .andExpect(header().string("Content-Type", "application/problem+json"))
                    .andExpect(jsonPath("$.title").value("Validation failed"))
                    .andExpect(jsonPath("$.instance").value("/api/auth/register"))
                    .andExpect(jsonPath("$.errors[*].field", containsInAnyOrder(
                            "email", "username", "password", "password")));
        }

        @Test
        void requiresAtLeastOneDigitInPassword() throws Exception {
            postRegister("bob@example.com", "bob", "passwordwithoutdigit")
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].field").value("password"))
                    .andExpect(jsonPath("$.errors[0].message").value("must contain at least one digit"));
        }

        @Test
        void rejectsMalformedJson() throws Exception {
            mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content("{oops"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.status").value(400));
        }

        private ResultActions postRegister(String email, String username, String password) throws Exception {
            return mockMvc.perform(post("/api/auth/register")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json(Map.of("email", email, "username", username, "password", password))));
        }
    }

    @Nested
    class Login {

        @Test
        void returnsAccessAndRefreshTokens() throws Exception {
            register("alice@example.com", "alice", DEFAULT_PASSWORD);

            AuthResponse tokens = login("Alice@Example.com", DEFAULT_PASSWORD);

            assertThat(tokens.accessToken()).isNotBlank();
            assertThat(tokens.refreshToken()).isNotBlank();
            assertThat(tokens.tokenType()).isEqualTo("Bearer");
            assertThat(tokens.expiresIn()).isEqualTo(15 * 60);
            assertThat(tokens.refreshExpiresIn()).isEqualTo(7 * 24 * 3600);
            // only the hash of the refresh token is stored
            assertThat(jdbcTemplate.queryForObject("SELECT token_hash FROM refresh_tokens", String.class))
                    .hasSize(64)
                    .isNotEqualTo(tokens.refreshToken());
        }

        @Test
        void rejectsWrongPasswordAndUnknownEmailWithTheSameMessage() throws Exception {
            register("alice@example.com", "alice", DEFAULT_PASSWORD);

            postLogin("alice@example.com", "wrongpassword1")
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.detail").value("Invalid email or password"));
            postLogin("nobody@example.com", DEFAULT_PASSWORD)
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.detail").value("Invalid email or password"));
        }

        @Test
        void rejectsDisabledAccountWith403() throws Exception {
            register("alice@example.com", "alice", DEFAULT_PASSWORD);
            jdbcTemplate.update("UPDATE users SET enabled = FALSE WHERE username = 'alice'");

            postLogin("alice@example.com", DEFAULT_PASSWORD)
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.detail").value("This account has been disabled"));
        }

        private ResultActions postLogin(String email, String password) throws Exception {
            return mockMvc.perform(post("/api/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json(Map.of("email", email, "password", password))));
        }
    }

    @Nested
    class AccessToken {

        @Test
        void meReturnsTheProfileOfTheCaller() throws Exception {
            String auth = bearerFor("alice");

            mockMvc.perform(get("/api/auth/me").header("Authorization", auth))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.username").value("alice"))
                    .andExpect(jsonPath("$.email").value("alice@example.com"));
        }

        @Test
        void missingTokenGives401ProblemDetail() throws Exception {
            mockMvc.perform(get("/api/auth/me"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(header().string("WWW-Authenticate", "Bearer"))
                    .andExpect(header().string("Content-Type", "application/problem+json"))
                    .andExpect(jsonPath("$.title").value("Unauthorized"))
                    .andExpect(jsonPath("$.instance").value("/api/auth/me"));
        }

        @Test
        void malformedTokenGives401() throws Exception {
            mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer not.a.jwt"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.detail").value("The access token is invalid or expired"));
        }

        @Test
        void expiredTokenGives401() throws Exception {
            registerAndLogin("alice");
            String userId = jdbcTemplate.queryForObject("SELECT id::text FROM users", String.class);
            Instant past = Instant.now().minus(1, ChronoUnit.HOURS);
            String expired = sign(JwtClaimsSet.builder().issuer("algo-visualizer").subject(userId)
                    .issuedAt(past).expiresAt(past.plus(15, ChronoUnit.MINUTES)).claim("role", "USER").build());

            mockMvc.perform(get("/api/auth/me").header("Authorization", bearer(expired)))
                    .andExpect(status().isUnauthorized());
        }

        @Test
        void tokenFromAnotherIssuerGives401() throws Exception {
            Instant now = Instant.now();
            String foreign = sign(JwtClaimsSet.builder().issuer("someone-else").subject(UUID.randomUUID().toString())
                    .issuedAt(now).expiresAt(now.plus(15, ChronoUnit.MINUTES)).claim("role", "ADMIN").build());

            mockMvc.perform(get("/api/auth/me").header("Authorization", bearer(foreign)))
                    .andExpect(status().isUnauthorized());
        }

        private String sign(JwtClaimsSet claims) {
            return jwtEncoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                    .getTokenValue();
        }
    }

    @Nested
    class Refresh {

        @Test
        void rotatesTheRefreshToken() throws Exception {
            AuthResponse first = registerAndLogin("alice");

            AuthResponse second = refresh(first.refreshToken());

            assertThat(second.refreshToken()).isNotEqualTo(first.refreshToken());
            mockMvc.perform(get("/api/auth/me").header("Authorization", bearer(second.accessToken())))
                    .andExpect(status().isOk());
            // the new refresh token works, the old one is revoked
            assertThat(refresh(second.refreshToken()).refreshToken()).isNotBlank();
            assertThat(jdbcTemplate.queryForObject(
                    "SELECT count(*) FROM refresh_tokens WHERE revoked = FALSE", Integer.class)).isEqualTo(1);
        }

        @Test
        void reusingARevokedTokenRevokesEverySessionOfTheUser() throws Exception {
            AuthResponse stolen = registerAndLogin("alice");
            AuthResponse otherDevice = login("alice@example.com", DEFAULT_PASSWORD);
            AuthResponse rotated = refresh(stolen.refreshToken());

            // the old token is presented again: reuse detected
            postRefresh(stolen.refreshToken())
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.detail").value(
                            "This refresh token has already been used; all sessions have been revoked"));

            // the revocation was committed despite the error: no token of the user works anymore
            postRefresh(rotated.refreshToken()).andExpect(status().isUnauthorized());
            postRefresh(otherDevice.refreshToken()).andExpect(status().isUnauthorized());
            assertThat(jdbcTemplate.queryForObject(
                    "SELECT count(*) FROM refresh_tokens WHERE revoked = FALSE", Integer.class)).isZero();
        }

        @Test
        void reuseDetectionDoesNotAffectOtherUsers() throws Exception {
            AuthResponse alice = registerAndLogin("alice");
            AuthResponse bob = registerAndLogin("bob");
            refresh(alice.refreshToken());
            postRefresh(alice.refreshToken()).andExpect(status().isUnauthorized());

            postRefresh(bob.refreshToken()).andExpect(status().isOk());
        }

        @Test
        void rejectsExpiredToken() throws Exception {
            AuthResponse tokens = registerAndLogin("alice");
            jdbcTemplate.update("UPDATE refresh_tokens SET created_at = now() - interval '8 days', "
                    + "expires_at = now() - interval '1 day'");

            postRefresh(tokens.refreshToken())
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.detail").value("The refresh token is invalid or expired"));
        }

        @Test
        void rejectsUnknownToken() throws Exception {
            postRefresh("does-not-exist").andExpect(status().isUnauthorized());
        }

        @Test
        void rejectsDisabledAccount() throws Exception {
            AuthResponse tokens = registerAndLogin("alice");
            jdbcTemplate.update("UPDATE users SET enabled = FALSE");

            postRefresh(tokens.refreshToken()).andExpect(status().isForbidden());
        }
    }

    @Nested
    class Logout {

        @Test
        void revokesTheRefreshTokenAndIsIdempotent() throws Exception {
            AuthResponse tokens = registerAndLogin("alice");

            postLogout(tokens.refreshToken()).andExpect(status().isNoContent());
            postLogout(tokens.refreshToken()).andExpect(status().isNoContent());

            postRefresh(tokens.refreshToken()).andExpect(status().isUnauthorized());
        }

        @Test
        void requiresARefreshToken() throws Exception {
            mockMvc.perform(post("/api/auth/logout").contentType(MediaType.APPLICATION_JSON).content("{}"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[*].field", hasItem("refreshToken")));
        }

        private ResultActions postLogout(String refreshToken) throws Exception {
            return mockMvc.perform(post("/api/auth/logout")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json(Map.of("refreshToken", refreshToken))));
        }
    }

    private AuthResponse refresh(String refreshToken) throws Exception {
        String body = postRefresh(refreshToken).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readValue(body, AuthResponse.class);
    }

    private ResultActions postRefresh(String refreshToken) throws Exception {
        return mockMvc.perform(post("/api/auth/refresh")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("refreshToken", refreshToken))));
    }
}
