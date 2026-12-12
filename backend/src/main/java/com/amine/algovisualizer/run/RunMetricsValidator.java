package com.amine.algovisualizer.run;

import com.amine.algovisualizer.algorithm.Algorithm;
import com.amine.algovisualizer.common.exception.FieldError;
import com.amine.algovisualizer.common.exception.InvalidRequestException;
import com.amine.algovisualizer.run.dto.RunRequest;
import com.amine.algovisualizer.scenario.Scenario;
import com.amine.algovisualizer.scenario.ScenarioInputValidator;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Consistency rules of the metrics sent by the front-end. The endpoint is open to anonymous
 * visitors, so the statistics must be protected against inconsistent or absurd values.
 *
 * <ul>
 *   <li>sorting: 5 to 200 elements, {@code swaps} required, no pathfinding metric,
 *       comparisons and swaps at most n² (no algorithm of the catalogue does more)</li>
 *   <li>pathfinding: 4 to 2500 cells, {@code visitedNodes} required, no {@code swaps},
 *       visited nodes and path length at most n, at most 4 relaxations per cell</li>
 *   <li>scenario: same category as the algorithm (the same array can be replayed with another
 *       sorting algorithm) and same size</li>
 * </ul>
 */
@Component
public class RunMetricsValidator {

    public static final int GRID_MIN_SIZE = 4;
    public static final int GRID_MAX_SIZE = 2500;

    public void validate(Algorithm algorithm, RunRequest request, Scenario scenario) {
        List<FieldError> errors = new ArrayList<>();
        int n = request.inputSize();
        switch (algorithm.getCategory()) {
            case SORTING -> validateSorting(request, n, errors);
            case PATHFINDING -> validatePathfinding(request, n, errors);
        }
        if (scenario != null) {
            if (scenario.getAlgorithm().getCategory() != algorithm.getCategory()) {
                errors.add(new FieldError("scenarioId", "belongs to a " + scenario.getAlgorithm().getCategory()
                        + " algorithm, not " + algorithm.getCategory()));
            } else {
                int scenarioSize = ScenarioInputValidator.sizeOf(scenario.getInputType(), scenario.getInputData());
                if (scenarioSize != n) {
                    errors.add(new FieldError("inputSize", "must match the size of the scenario (" + scenarioSize + ")"));
                }
            }
        }
        if (!errors.isEmpty()) {
            throw new InvalidRequestException(errors);
        }
    }

    private static void validateSorting(RunRequest request, int n, List<FieldError> errors) {
        if (n < ScenarioInputValidator.ARRAY_MIN_LENGTH || n > ScenarioInputValidator.ARRAY_MAX_LENGTH) {
            errors.add(new FieldError("inputSize", "must be between " + ScenarioInputValidator.ARRAY_MIN_LENGTH
                    + " and " + ScenarioInputValidator.ARRAY_MAX_LENGTH + " for a sorting algorithm"));
        }
        long max = (long) n * n;
        if (request.comparisons() > max) {
            errors.add(new FieldError("comparisons", "cannot exceed n² (" + max + ")"));
        }
        if (request.swaps() == null) {
            errors.add(new FieldError("swaps", "is required for a sorting algorithm"));
        } else if (request.swaps() > max) {
            errors.add(new FieldError("swaps", "cannot exceed n² (" + max + ")"));
        }
        if (request.visitedNodes() != null) {
            errors.add(new FieldError("visitedNodes", "must be null for a sorting algorithm"));
        }
        if (request.pathLength() != null) {
            errors.add(new FieldError("pathLength", "must be null for a sorting algorithm"));
        }
    }

    private static void validatePathfinding(RunRequest request, int n, List<FieldError> errors) {
        if (n < GRID_MIN_SIZE || n > GRID_MAX_SIZE) {
            errors.add(new FieldError("inputSize", "must be between " + GRID_MIN_SIZE + " and " + GRID_MAX_SIZE
                    + " cells for a pathfinding algorithm"));
        }
        if (request.comparisons() > 4L * n) {
            errors.add(new FieldError("comparisons", "cannot exceed 4 relaxations per cell (" + 4L * n + ")"));
        }
        if (request.visitedNodes() == null) {
            errors.add(new FieldError("visitedNodes", "is required for a pathfinding algorithm"));
        } else if (request.visitedNodes() > n) {
            errors.add(new FieldError("visitedNodes", "cannot exceed the number of cells (" + n + ")"));
        }
        if (request.pathLength() != null && request.pathLength() > n) {
            errors.add(new FieldError("pathLength", "cannot exceed the number of cells (" + n + ")"));
        }
        if (request.swaps() != null) {
            errors.add(new FieldError("swaps", "must be null for a pathfinding algorithm"));
        }
    }
}
