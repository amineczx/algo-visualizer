package com.amine.algovisualizer.quiz.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * Answers of an attempt, one per question. An unanswered question counts as wrong.
 */
public record AttemptRequest(@NotEmpty @Size(max = 100) List<@Valid @NotNull Answer> answers) {

    public record Answer(@NotNull Long questionId, @NotNull Long choiceId) {
    }
}
