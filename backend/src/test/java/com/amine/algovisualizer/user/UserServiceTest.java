package com.amine.algovisualizer.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.amine.algovisualizer.auth.RefreshTokenService;
import com.amine.algovisualizer.common.exception.ConflictException;
import com.amine.algovisualizer.common.exception.InvalidRequestException;
import com.amine.algovisualizer.common.exception.ResourceNotFoundException;
import com.amine.algovisualizer.user.dto.ChangePasswordRequest;
import com.amine.algovisualizer.user.dto.UpdateProfileRequest;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private UserMapper userMapper;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private RefreshTokenService refreshTokenService;

    private UserService userService;
    private User user;
    private UUID userId;

    @BeforeEach
    void setUp() {
        userService = new UserService(userRepository, userMapper, passwordEncoder, refreshTokenService);
        userId = UUID.randomUUID();
        user = new User("alice@example.com", "alice", "old-hash", Role.USER);
        user.setId(userId);
    }

    @Test
    void updateProfileRejectsAUsernameOwnedBySomeoneElse() {
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userRepository.existsByUsernameIgnoreCaseAndIdNot("bob", userId)).thenReturn(true);

        assertThatThrownBy(() -> userService.updateProfile(userId, new UpdateProfileRequest("bob")))
                .isInstanceOf(ConflictException.class);
        assertThat(user.getUsername()).isEqualTo("alice");
    }

    @Test
    void changePasswordHashesTheNewPasswordAndRevokesSessions() {
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password1", "old-hash")).thenReturn(true);
        when(passwordEncoder.encode("password2")).thenReturn("new-hash");

        userService.changePassword(userId, new ChangePasswordRequest("password1", "password2"));

        assertThat(user.getPasswordHash()).isEqualTo("new-hash");
        verify(refreshTokenService).revokeAll(userId);
    }

    @Test
    void changePasswordFailsWithWrongCurrentPassword() {
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong1", "old-hash")).thenReturn(false);

        assertThatThrownBy(() -> userService.changePassword(userId, new ChangePasswordRequest("wrong1", "password2")))
                .isInstanceOf(InvalidRequestException.class);
        verify(refreshTokenService, never()).revokeAll(any());
        assertThat(user.getPasswordHash()).isEqualTo("old-hash");
    }

    @Test
    void changePasswordRejectsTheSamePassword() {
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password1", "old-hash")).thenReturn(true);

        assertThatThrownBy(() -> userService.changePassword(userId, new ChangePasswordRequest("password1", "password1")))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void deleteAccountOfUnknownUserGives404() {
        when(userRepository.findById(userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userService.deleteAccount(userId)).isInstanceOf(ResourceNotFoundException.class);
        verify(userRepository, never()).delete(any());
    }
}
