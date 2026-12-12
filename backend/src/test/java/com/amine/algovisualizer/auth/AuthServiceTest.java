package com.amine.algovisualizer.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.amine.algovisualizer.auth.dto.AuthResponse;
import com.amine.algovisualizer.auth.dto.LoginRequest;
import com.amine.algovisualizer.auth.dto.RegisterRequest;
import com.amine.algovisualizer.common.exception.ConflictException;
import com.amine.algovisualizer.common.exception.InvalidRequestException;
import com.amine.algovisualizer.common.exception.UnauthorizedException;
import com.amine.algovisualizer.user.Role;
import com.amine.algovisualizer.user.User;
import com.amine.algovisualizer.user.UserMapper;
import com.amine.algovisualizer.user.UserRepository;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private AccessTokenService accessTokenService;
    @Mock
    private RefreshTokenService refreshTokenService;
    @Mock
    private UserMapper userMapper;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        when(passwordEncoder.encode(anyString())).thenAnswer(inv -> "hashed:" + inv.getArgument(0));
        authService = new AuthService(userRepository, passwordEncoder, accessTokenService, refreshTokenService,
                userMapper);
    }

    @Test
    void registerNormalizesTheEmailAndHashesThePassword() {
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        authService.register(new RegisterRequest(" Alice@Example.COM ", "alice", "password1"));

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(userRepository).saveAndFlush(saved.capture());
        assertThat(saved.getValue().getEmail()).isEqualTo("alice@example.com");
        assertThat(saved.getValue().getPasswordHash()).isEqualTo("hashed:password1");
        assertThat(saved.getValue().getRole()).isEqualTo(Role.USER);
    }

    @Test
    void registerFailsWhenEmailIsTaken() {
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(new RegisterRequest("alice@example.com", "alice", "password1")))
                .isInstanceOf(ConflictException.class);
        verify(userRepository, never()).saveAndFlush(any());
    }

    @Test
    void registerFailsWhenUsernameIsTaken() {
        when(userRepository.existsByUsernameIgnoreCase("alice")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(new RegisterRequest("alice@example.com", "alice", "password1")))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void registerRejectsPasswordsLongerThan72Bytes() {
        String password = "é".repeat(40) + "1"; // 41 characters but 81 bytes

        assertThatThrownBy(() -> authService.register(new RegisterRequest("a@example.com", "alice", password)))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void loginWithUnknownEmailStillComparesAHashAndFails() {
        when(userRepository.findByEmail("nobody@example.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(new LoginRequest("nobody@example.com", "password1")))
                .isInstanceOf(UnauthorizedException.class);
        // a BCrypt comparison happens anyway, against the dummy hash
        verify(passwordEncoder).matches(eq("timing-attack-protection-1"), anyString());
    }

    @Test
    void loginWithWrongPasswordFailsBeforeRevealingThatTheAccountIsDisabled() {
        User user = user();
        user.setEnabled(false);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong", "hash")).thenReturn(false);

        assertThatThrownBy(() -> authService.login(new LoginRequest("alice@example.com", "wrong")))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void loginWithDisabledAccountFails() {
        User user = user();
        user.setEnabled(false);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password1", "hash")).thenReturn(true);

        assertThatThrownBy(() -> authService.login(new LoginRequest("alice@example.com", "password1")))
                .isInstanceOf(AccountDisabledException.class);
        verify(refreshTokenService, never()).create(any());
    }

    @Test
    void loginIssuesATokenPair() {
        User user = user();
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password1", "hash")).thenReturn(true);
        when(accessTokenService.issue(user)).thenReturn("access");
        when(accessTokenService.accessTokenTtlSeconds()).thenReturn(900L);
        when(refreshTokenService.create(user)).thenReturn("refresh");

        AuthResponse response = authService.login(new LoginRequest("ALICE@example.com", "password1"));

        assertThat(response.accessToken()).isEqualTo("access");
        assertThat(response.refreshToken()).isEqualTo("refresh");
        assertThat(response.expiresIn()).isEqualTo(900L);
    }

    private static User user() {
        User user = new User("alice@example.com", "alice", "hash", Role.USER);
        user.setId(UUID.randomUUID());
        return user;
    }
}
