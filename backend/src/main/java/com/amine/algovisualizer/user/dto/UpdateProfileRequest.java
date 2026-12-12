package com.amine.algovisualizer.user.dto;

import com.amine.algovisualizer.user.UserConstraints;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record UpdateProfileRequest(
        @NotBlank @Pattern(regexp = UserConstraints.USERNAME_REGEX, message = UserConstraints.USERNAME_MESSAGE)
        String username) {
}
