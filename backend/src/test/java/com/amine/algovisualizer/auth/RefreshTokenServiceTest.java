package com.amine.algovisualizer.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.amine.algovisualizer.common.exception.UnauthorizedException;
import com.amine.algovisualizer.common.security.JwtProperties;
import com.amine.algovisualizer.user.Role;
import com.amine.algovisualizer.user.User;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceTest {

    private static final Instant NOW = Instant.parse("2026-01-15T10:00:00Z");

    @Mock
    private RefreshTokenRepository repository;

    private RefreshTokenService service;
    private User user;

    @BeforeEach
    void setUp() {
        JwtProperties properties = new JwtProperties("x".repeat(32), "test", Duration.ofMinutes(15), Duration.ofDays(7));
        service = new RefreshTokenService(repository, properties, Clock.fixed(NOW, ZoneOffset.UTC));
        user = new User("alice@example.com", "alice", "hash", Role.USER);
        user.setId(UUID.randomUUID());
    }

    @Test
    void createStoresOnlyTheHashWithA7DayExpiry() {
        String raw = service.create(user);

        ArgumentCaptor<RefreshToken> saved = ArgumentCaptor.forClass(RefreshToken.class);
        verify(repository).save(saved.capture());
        assertThat(saved.getValue().getTokenHash()).isEqualTo(RefreshTokenService.hash(raw)).isNotEqualTo(raw);
        assertThat(saved.getValue().getExpiresAt()).isEqualTo(NOW.plus(Duration.ofDays(7)));
        assertThat(raw).hasSize(43); // 32 random bytes, base64url without padding
    }

    @Test
    void rotateRevokesTheOldTokenAndIssuesANewOne() {
        RefreshToken token = storedToken("raw", NOW.plusSeconds(60), false);

        RefreshTokenService.Rotation rotation = service.rotate("raw");

        assertThat(token.isRevoked()).isTrue();
        assertThat(rotation.user()).isSameAs(user);
        assertThat(rotation.newRefreshToken()).isNotEqualTo("raw");
        verify(repository).save(any(RefreshToken.class));
    }

    @Test
    void rotateWithRevokedTokenRevokesAllTokensOfTheUser() {
        storedToken("raw", NOW.plusSeconds(60), true);

        assertThatThrownBy(() -> service.rotate("raw")).isInstanceOf(RefreshTokenReuseException.class);
        verify(repository).revokeAllByUserId(user.getId());
        verify(repository, never()).save(any());
    }

    @Test
    void rotateWithExpiredTokenFails() {
        storedToken("raw", NOW, false);

        assertThatThrownBy(() -> service.rotate("raw"))
                .isInstanceOf(UnauthorizedException.class)
                .isNotInstanceOf(RefreshTokenReuseException.class);
        verify(repository, never()).revokeAllByUserId(any());
    }

    @Test
    void rotateWithUnknownTokenFails() {
        when(repository.findByTokenHashForUpdate(anyString())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.rotate("unknown")).isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void rotateForDisabledUserFails() {
        user.setEnabled(false);
        storedToken("raw", NOW.plusSeconds(60), false);

        assertThatThrownBy(() -> service.rotate("raw")).isInstanceOf(AccountDisabledException.class);
    }

    @Test
    void hashIsDeterministicSha256Hex() {
        assertThat(RefreshTokenService.hash("abc"))
                .isEqualTo("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    }

    private RefreshToken storedToken(String raw, Instant expiresAt, boolean revoked) {
        RefreshToken token = new RefreshToken(user, RefreshTokenService.hash(raw), NOW.minusSeconds(3600), expiresAt);
        token.setRevoked(revoked);
        when(repository.findByTokenHashForUpdate(RefreshTokenService.hash(raw))).thenReturn(Optional.of(token));
        return token;
    }
}
