package com.amine.algovisualizer.scenario;

import com.amine.algovisualizer.algorithm.AlgorithmCategory;

public enum InputType {
    /** Array of integers, input of the sorting algorithms. */
    ARRAY,
    /** 2D grid with walls, a start and an end, input of the pathfinding algorithms. */
    GRID;

    public static InputType expectedFor(AlgorithmCategory category) {
        return switch (category) {
            case SORTING -> ARRAY;
            case PATHFINDING -> GRID;
        };
    }
}
