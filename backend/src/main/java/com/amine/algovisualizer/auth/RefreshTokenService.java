package com.amine.algovisualizer.auth;

import com.amine.algovisualizer.common.exception.UnauthorizedException;
import com.amine.algovisualizer.common.security.JwtProperties;
import com.amine.algovisualizer.user.User;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Lifecycle of the refresh tokens: creation, rotation with reuse detection, revocation.
 *
 * <p>A refresh token is an opaque random value (256 bits), not a JWT: it only has to be looked up
 * in the database, where it can be revoked at any time.
 */
@Service
public class RefreshTokenService {

    private static final Logger log = LoggerFactory.getLogger(RefreshTokenService.class);
    private static final int TOKEN_BYTES = 32;

    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtProperties jwtProperties;
    private final Clock clock;
    private final SecureRandom secureRandom = new SecureRandom();

    public RefreshTokenService(RefreshTokenRepository refreshTokenRepository, JwtProperties jwtProperties,
                               Clock clock) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.jwtProperties = jwtProperties;
        this.clock = clock;
    }

    /** Result of a successful rotation: the user and the new raw token to send back to the client. */
    public record Rotation(User user, String newRefreshToken) {
    }

    /** Creates and stores a new refresh token; returns the raw value, which is never stored. */
    @Transactional
    public String create(User user) {
        String rawToken = generateRawToken();
        Instant now = clock.instant();
        refreshTokenRepository.save(new RefreshToken(user, hash(rawToken), now, now.plus(jwtProperties.refreshTokenTtl())));
        return rawToken;
    }

    /**
     * Exchanges a valid refresh token for a new one; the old one is revoked (rotation).
     *
     * <p>If the presented token was already revoked, every token of its owner is revoked. That
     * revocation must be committed even though the method then fails, hence {@code noRollbackFor}.
     */
    @Transactional(noRollbackFor = RefreshTokenReuseException.class)
    public Rotation rotate(String rawToken) {
        RefreshToken token = refreshTokenRepository.findByTokenHashForUpdate(hash(rawToken))
                .orElseThrow(RefreshTokenService::invalidToken);
        User user = token.getUser();

        if (token.isRevoked()) {
            int revoked = refreshTokenRepository.revokeAllByUserId(user.getId());
            log.warn("Refresh token reuse detected for user {}: {} active token(s) revoked", user.getId(), revoked);
            throw new RefreshTokenReuseException();
        }
        if (token.isExpired(clock.instant())) {
            throw invalidToken();
        }
        if (!user.isEnabled()) {
            throw new AccountDisabledException();
        }

        token.setRevoked(true);
        return new Rotation(user, create(user));
    }

    /** Revokes one token (logout). Unknown or already revoked tokens are ignored: logout is idempotent. */
    @Transactional
    public void revoke(String rawToken) {
        refreshTokenRepository.findByTokenHash(hash(rawToken)).ifPresent(token -> token.setRevoked(true));
    }

    /** Revokes every token of a user (password change, account disabled...). */
    @Transactional
    public void revokeAll(UUID userId) {
        refreshTokenRepository.revokeAllByUserId(userId);
    }

    static String hash(String rawToken) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available", e);
        }
    }

    private String generateRawToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static UnauthorizedException invalidToken() {
        return new UnauthorizedException("The refresh token is invalid or expired");
    }
}
