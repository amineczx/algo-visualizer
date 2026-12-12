package com.amine.algovisualizer.user.dto;

import com.amine.algovisualizer.user.UserConstraints;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ChangePasswordRequest(
        @NotBlank @Size(max = 128) String currentPassword,
        @NotBlank
        @Size(min = UserConstraints.PASSWORD_MIN, max = UserConstraints.PASSWORD_MAX,
                message = UserConstraints.PASSWORD_SIZE_MESSAGE)
        @Pattern(regexp = UserConstraints.PASSWORD_REGEX, message = UserConstraints.PASSWORD_DIGIT_MESSAGE)
        String newPassword) {

    @Override
    public String toString() {
        return "ChangePasswordRequest[currentPassword=****, newPassword=****]";
    }
}
