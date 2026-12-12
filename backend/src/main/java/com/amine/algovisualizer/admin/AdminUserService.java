package com.amine.algovisualizer.admin;

import com.amine.algovisualizer.admin.dto.AdminUserResponse;
import com.amine.algovisualizer.auth.RefreshTokenService;
import com.amine.algovisualizer.common.exception.ConflictException;
import com.amine.algovisualizer.common.web.PageResponse;
import com.amine.algovisualizer.user.User;
import com.amine.algovisualizer.user.UserRepository;
import com.amine.algovisualizer.user.UserService;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AdminUserService {

    private final UserRepository userRepository;
    private final UserService userService;
    private final RefreshTokenService refreshTokenService;
    private final AdminMapper mapper;

    public AdminUserService(UserRepository userRepository, UserService userService,
                            RefreshTokenService refreshTokenService, AdminMapper mapper) {
        this.userRepository = userRepository;
        this.userService = userService;
        this.refreshTokenService = refreshTokenService;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminUserResponse> list(Pageable pageable) {
        return PageResponse.of(userRepository.findAll(pageable), mapper::toResponse);
    }

    /**
     * Disabling an account revokes its refresh tokens: it can no longer log in nor refresh. An access
     * token already issued stays valid until it expires (15 minutes), the usual trade-off of stateless JWT.
     */
    public AdminUserResponse setEnabled(UUID adminId, UUID userId, boolean enabled) {
        if (adminId.equals(userId) && !enabled) {
            throw new ConflictException("You cannot disable your own account");
        }
        User user = userService.getUser(userId);
        user.setEnabled(enabled);
        if (!enabled) {
            refreshTokenService.revokeAll(userId);
        }
        return mapper.toResponse(userRepository.saveAndFlush(user));
    }
}
