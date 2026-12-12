package com.amine.algovisualizer.admin.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * @param position optional: appended at the end when omitted
 * @param correct  optional, {@code false} by default; {@code true} makes it the only correct choice
 */
public record AdminChoiceRequest(
        @Min(1) Integer position,
        @NotBlank @Size(max = 500) String label,
        Boolean correct) {

    public boolean isCorrect() {
        return Boolean.TRUE.equals(correct);
    }
}
