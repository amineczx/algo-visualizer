package com.amine.algovisualizer.support;

import com.amine.algovisualizer.algorithm.Algorithm;
import com.amine.algovisualizer.algorithm.AlgorithmCategory;
import com.amine.algovisualizer.algorithm.AlgorithmCode;
import org.springframework.test.util.ReflectionTestUtils;

/** Builds {@link Algorithm} instances for unit tests (the entity is immutable and has no setters). */
public final class TestAlgorithms {

    private TestAlgorithms() {
    }

    public static Algorithm bubbleSort() {
        return of(1L, AlgorithmCode.BUBBLE_SORT, AlgorithmCategory.SORTING);
    }

    public static Algorithm quickSort() {
        return of(5L, AlgorithmCode.QUICK_SORT, AlgorithmCategory.SORTING);
    }

    public static Algorithm dijkstra() {
        return of(6L, AlgorithmCode.DIJKSTRA, AlgorithmCategory.PATHFINDING);
    }

    public static Algorithm of(Long id, AlgorithmCode code, AlgorithmCategory category) {
        Algorithm algorithm = new Algorithm();
        ReflectionTestUtils.setField(algorithm, "id", id);
        ReflectionTestUtils.setField(algorithm, "code", code);
        ReflectionTestUtils.setField(algorithm, "category", category);
        return algorithm;
    }
}
