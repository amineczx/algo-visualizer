package com.amine.algovisualizer.auth;

import com.amine.algovisualizer.auth.dto.AuthResponse;
import com.amine.algovisualizer.auth.dto.LoginRequest;
import com.amine.algovisualizer.auth.dto.RegisterRequest;
import com.amine.algovisualizer.common.exception.ConflictException;
import com.amine.algovisualizer.common.exception.UnauthorizedException;
import com.amine.algovisualizer.user.PasswordPolicy;
import com.amine.algovisualizer.user.Role;
import com.amine.algovisualizer.user.User;
import com.amine.algovisualizer.user.UserMapper;
import com.amine.algovisualizer.user.UserRepository;
import com.amine.algovisualizer.user.dto.UserResponse;
import java.util.Locale;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AccessTokenService accessTokenService;
    private final RefreshTokenService refreshTokenService;
    private final UserMapper userMapper;
    /** Hash compared when the email is unknown, so that response time does not reveal which emails exist. */
    private final String dummyPasswordHash;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       AccessTokenService accessTokenService, RefreshTokenService refreshTokenService,
                       UserMapper userMapper) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.accessTokenService = accessTokenService;
        this.refreshTokenService = refreshTokenService;
        this.userMapper = userMapper;
        this.dummyPasswordHash = passwordEncoder.encode("timing-attack-protection-1");
    }

    @Transactional
    public UserResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        String username = request.username().trim();
        PasswordPolicy.requireBcryptCompatible("password", request.password());

        // friendly 409 messages; the unique indexes remain the real guarantee under concurrency
        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("This email is already registered");
        }
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ConflictException("This username is already taken");
        }

        User user = new User(email, username, passwordEncoder.encode(request.password()), Role.USER);
        // flush so that the INSERT runs now and fills created_at before the response is built
        return userMapper.toResponse(userRepository.saveAndFlush(user));
    }

    /**
     * Checks the credentials and issues a token pair. The password is verified before the
     * {@code enabled} flag, so that the account status is only revealed to its owner.
     */
    @Transactional
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(normalizeEmail(request.email())).orElse(null);
        boolean passwordMatches;
        if (user == null || !PasswordPolicy.isBcryptCompatible(request.password())) {
            passwordEncoder.matches("timing-attack-protection-1", dummyPasswordHash);
            passwordMatches = false;
        } else {
            passwordMatches = passwordEncoder.matches(request.password(), user.getPasswordHash());
        }
        if (!passwordMatches) {
            throw new UnauthorizedException("Invalid email or password");
        }
        if (!user.isEnabled()) {
            throw new AccountDisabledException();
        }
        return tokensFor(user, refreshTokenService.create(user));
    }

    /** Not transactional on purpose: the transaction boundary is {@link RefreshTokenService#rotate}. */
    public AuthResponse refresh(String refreshToken) {
        RefreshTokenService.Rotation rotation = refreshTokenService.rotate(refreshToken);
        return tokensFor(rotation.user(), rotation.newRefreshToken());
    }

    public void logout(String refreshToken) {
        refreshTokenService.revoke(refreshToken);
    }

    private AuthResponse tokensFor(User user, String refreshToken) {
        return new AuthResponse(accessTokenService.issue(user), refreshToken, AuthResponse.BEARER,
                accessTokenService.accessTokenTtlSeconds(), accessTokenService.refreshTokenTtlSeconds());
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
