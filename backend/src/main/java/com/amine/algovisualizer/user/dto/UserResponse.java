package com.amine.algovisualizer.user.dto;

import com.amine.algovisualizer.user.Role;
import java.time.Instant;
import java.util.UUID;

/** Profile of the authenticated user. */
public record UserResponse(UUID id, String email, String username, Role role, Instant createdAt) {
}
