package com.amine.algovisualizer.admin.dto;

import com.amine.algovisualizer.quiz.QuestionType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * A question with all its choices (POST, and PUT which replaces the choices).
 * Exactly one choice must be correct.
 *
 * @param position optional: appended at the end when omitted
 */
public record AdminQuestionRequest(
        @Min(1) Integer position,
        @NotNull QuestionType type,
        @NotBlank @Size(max = 2000) String prompt,
        @NotBlank @Size(max = 2000) String explanation,
        @NotNull @Size(min = 2, max = 6) List<@Valid @NotNull AdminChoiceRequest> choices) {
}
