package com.amine.algovisualizer.algorithm.dto;

import com.amine.algovisualizer.algorithm.AlgorithmCategory;
import com.amine.algovisualizer.algorithm.AlgorithmCode;

/**
 * @param stable {@code null} (omitted from the JSON) for pathfinding algorithms
 */
public record AlgorithmResponse(AlgorithmCode code, String name, AlgorithmCategory category,
                                TimeComplexity timeComplexity, String spaceComplexity, Boolean stable,
                                String description) {

    public record TimeComplexity(String best, String average, String worst) {
    }
}
