package com.amine.algovisualizer.scenario.dto;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import com.amine.algovisualizer.scenario.InputType;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.JsonNode;
import java.time.Instant;

/** Only the username of the owner is exposed, never the email. */
public record ScenarioResponse(Long id, String title, AlgorithmCode algorithmCode, InputType inputType,
                               JsonNode inputData, int inputSize, @JsonProperty("isPublic") boolean isPublic,
                               String ownerUsername, Instant createdAt, Instant updatedAt) {
}
