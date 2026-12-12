package com.amine.algovisualizer.progress;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class ProgressPolicyTest {

    @ParameterizedTest(name = "{0} runs, best quiz {1} -> {2} %")
    @CsvSource(nullValues = "null", value = {
            "0, null, 0",
            "1, null, 16",
            "3, null, 50",
            "10, null, 50",
            "0, 40, 25",
            "0, 80, 50",
            "0, 100, 50",
            "2, 80, 83",
            "3, 79, 99",
            "3, 80, 100"
    })
    void completionPercentageWeighsRunsAndQuizEqually(int runs, Integer bestQuiz, int expected) {
        assertThat(ProgressPolicy.completionPercentage(runs, bestQuiz)).isEqualTo(expected);
    }

    @ParameterizedTest
    @CsvSource({"79, false", "80, true", "100, true"})
    void passingScoreIs80Percent(int percentage, boolean passing) {
        assertThat(ProgressPolicy.isPassing(percentage)).isEqualTo(passing);
    }
}
