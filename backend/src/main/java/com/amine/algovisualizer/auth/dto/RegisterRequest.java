package com.amine.algovisualizer.auth.dto;

import com.amine.algovisualizer.user.UserConstraints;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank @Email @Size(max = 255) String email,
        @NotBlank @Pattern(regexp = UserConstraints.USERNAME_REGEX, message = UserConstraints.USERNAME_MESSAGE)
        String username,
        @NotBlank
        @Size(min = UserConstraints.PASSWORD_MIN, max = UserConstraints.PASSWORD_MAX,
                message = UserConstraints.PASSWORD_SIZE_MESSAGE)
        @Pattern(regexp = UserConstraints.PASSWORD_REGEX, message = UserConstraints.PASSWORD_DIGIT_MESSAGE)
        String password) {

    @Override
    public String toString() {
        return "RegisterRequest[email=" + email + ", username=" + username + ", password=****]";
    }
}
