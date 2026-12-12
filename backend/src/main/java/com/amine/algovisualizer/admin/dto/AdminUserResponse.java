package com.amine.algovisualizer.admin.dto;

import com.amine.algovisualizer.user.Role;
import java.time.Instant;
import java.util.UUID;

/** User as seen by an administrator (the email is visible here, and only here). */
public record AdminUserResponse(UUID id, String email, String username, Role role, boolean enabled,
                                Instant createdAt) {
}
