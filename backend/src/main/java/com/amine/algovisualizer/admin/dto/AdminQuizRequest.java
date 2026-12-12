package com.amine.algovisualizer.admin.dto;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Metadata of a quiz (POST and PUT). Questions are managed through their own endpoints. */
public record AdminQuizRequest(
        @NotNull AlgorithmCode algorithmCode,
        @NotBlank @Size(max = 150) String title,
        @Size(max = 2000) String description) {
}
