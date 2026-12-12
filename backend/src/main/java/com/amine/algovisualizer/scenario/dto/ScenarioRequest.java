package com.amine.algovisualizer.scenario.dto;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import com.amine.algovisualizer.scenario.InputType;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Body of POST and PUT /api/scenarios (PUT replaces the whole scenario).
 * The content of {@code inputData} is checked by {@code ScenarioInputValidator}.
 *
 * @param isPublic optional, {@code false} by default
 */
public record ScenarioRequest(
        @NotNull AlgorithmCode algorithmCode,
        @NotBlank @Size(max = 100) String title,
        @NotNull InputType inputType,
        @NotNull JsonNode inputData,
        @JsonProperty("isPublic") Boolean isPublic) {
}
