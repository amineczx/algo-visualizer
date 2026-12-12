package com.amine.algovisualizer.run;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import com.amine.algovisualizer.common.exception.FieldError;
import com.amine.algovisualizer.common.exception.InvalidRequestException;
import com.amine.algovisualizer.run.dto.RunRequest;
import com.amine.algovisualizer.scenario.InputType;
import com.amine.algovisualizer.scenario.Scenario;
import com.amine.algovisualizer.support.TestAlgorithms;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import org.junit.jupiter.api.Test;

class RunMetricsValidatorTest {

    private final RunMetricsValidator validator = new RunMetricsValidator();

    @Test
    void acceptsConsistentSortingMetrics() {
        assertThatCode(() -> validator.validate(TestAlgorithms.bubbleSort(), sorting(10, 45L, 20L), null))
                .doesNotThrowAnyException();
    }

    @Test
    void sortingRequiresSwapsAndRejectsPathfindingMetrics() {
        RunRequest request = new RunRequest(AlgorithmCode.BUBBLE_SORT, null, 10, 45L, null, 12, 5, 100L);

        assertThat(errors(() -> validator.validate(TestAlgorithms.bubbleSort(), request, null)))
                .extracting(FieldError::field).containsExactly("swaps", "visitedNodes", "pathLength");
    }

    @Test
    void sortingRejectsImpossibleCountsAndSizes() {
        assertThat(errors(() -> validator.validate(TestAlgorithms.bubbleSort(), sorting(10, 101L, 101L), null)))
                .extracting(FieldError::field).containsExactly("comparisons", "swaps");
        assertThat(errors(() -> validator.validate(TestAlgorithms.bubbleSort(), sorting(201, 10L, 10L), null)))
                .extracting(FieldError::field).containsExactly("inputSize");
    }

    @Test
    void acceptsPathfindingWithoutPath() {
        RunRequest unreachable = new RunRequest(AlgorithmCode.DIJKSTRA, null, 100, 150L, null, 60, null, 300L);

        assertThatCode(() -> validator.validate(TestAlgorithms.dijkstra(), unreachable, null)).doesNotThrowAnyException();
    }

    @Test
    void pathfindingRequiresVisitedNodesAndRejectsSwaps() {
        RunRequest request = new RunRequest(AlgorithmCode.DIJKSTRA, null, 100, 150L, 3L, null, 120, 300L);

        assertThat(errors(() -> validator.validate(TestAlgorithms.dijkstra(), request, null)))
                .extracting(FieldError::field).containsExactly("visitedNodes", "pathLength", "swaps");
    }

    @Test
    void scenarioOfTheSameCategoryCanBeReplayedWithAnotherAlgorithm() {
        Scenario bubbleScenario = arrayScenario(10);

        assertThatCode(() -> validator.validate(TestAlgorithms.quickSort(), sorting(10, 30L, 10L), bubbleScenario))
                .doesNotThrowAnyException();
        assertThat(errors(() -> validator.validate(TestAlgorithms.quickSort(), sorting(12, 30L, 10L), bubbleScenario)))
                .extracting(FieldError::message).containsExactly("must match the size of the scenario (10)");
    }

    @Test
    void scenarioOfAnotherCategoryIsRejected() {
        RunRequest request = new RunRequest(AlgorithmCode.DIJKSTRA, 1L, 10, 10L, null, 5, 3, 100L);

        assertThat(errors(() -> validator.validate(TestAlgorithms.dijkstra(), request, arrayScenario(10))))
                .extracting(FieldError::field).contains("scenarioId");
    }

    private static RunRequest sorting(int size, Long comparisons, Long swaps) {
        return new RunRequest(AlgorithmCode.BUBBLE_SORT, null, size, comparisons, swaps, null, null, 120L);
    }

    private static Scenario arrayScenario(int size) {
        Scenario scenario = new Scenario();
        scenario.setAlgorithm(TestAlgorithms.bubbleSort());
        scenario.setInputType(InputType.ARRAY);
        scenario.setInputData(new ObjectMapper().valueToTree(java.util.Collections.nCopies(size, 7)));
        return scenario;
    }

    private static List<FieldError> errors(Runnable action) {
        try {
            action.run();
        } catch (InvalidRequestException e) {
            return e.getErrors();
        }
        throw new AssertionError("Expected an InvalidRequestException");
    }
}
