package com.amine.algovisualizer.user;

import com.amine.algovisualizer.auth.RefreshTokenService;
import com.amine.algovisualizer.common.exception.ConflictException;
import com.amine.algovisualizer.common.exception.InvalidRequestException;
import com.amine.algovisualizer.common.exception.ResourceNotFoundException;
import com.amine.algovisualizer.user.dto.ChangePasswordRequest;
import com.amine.algovisualizer.user.dto.UpdateProfileRequest;
import com.amine.algovisualizer.user.dto.UserResponse;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;

    public UserService(UserRepository userRepository, UserMapper userMapper, PasswordEncoder passwordEncoder,
                       RefreshTokenService refreshTokenService) {
        this.userRepository = userRepository;
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenService = refreshTokenService;
    }

    @Transactional(readOnly = true)
    public UserResponse getProfile(UUID userId) {
        return userMapper.toResponse(getUser(userId));
    }

    /** Loads a user or fails with 404 (e.g. the account was deleted while its access token is still valid). */
    @Transactional(readOnly = true)
    public User getUser(UUID userId) {
        return userRepository.findById(userId).orElseThrow(() -> ResourceNotFoundException.of("User", userId));
    }

    /** Changing only the case of one's own username ("alice" to "Alice") is allowed. */
    @Transactional
    public UserResponse updateProfile(UUID userId, UpdateProfileRequest request) {
        User user = getUser(userId);
        String username = request.username().trim();
        if (userRepository.existsByUsernameIgnoreCaseAndIdNot(username, userId)) {
            throw new ConflictException("This username is already taken");
        }
        user.setUsername(username);
        return userMapper.toResponse(userRepository.saveAndFlush(user));
    }

    /**
     * Changes the password and revokes every refresh token: the other sessions (possibly an attacker
     * who knew the old password) must log in again. Already issued access tokens expire within 15 minutes.
     */
    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest request) {
        User user = getUser(userId);
        if (!PasswordPolicy.isBcryptCompatible(request.currentPassword())
                || !passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new InvalidRequestException("currentPassword", "is incorrect");
        }
        PasswordPolicy.requireBcryptCompatible("newPassword", request.newPassword());
        if (request.newPassword().equals(request.currentPassword())) {
            throw new InvalidRequestException("newPassword", "must be different from the current password");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        refreshTokenService.revokeAll(userId);
    }

    /**
     * Deletes the account. Its data (refresh tokens, scenarios, runs, quiz attempts, progress)
     * is removed by the ON DELETE CASCADE foreign keys, in the same statement.
     */
    @Transactional
    public void deleteAccount(UUID userId) {
        userRepository.delete(getUser(userId));
    }
}
