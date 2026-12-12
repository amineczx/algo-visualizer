package com.amine.algovisualizer.quiz.dto;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import java.time.Instant;

public record AttemptSummaryResponse(Long id, Long quizId, String quizTitle, AlgorithmCode algorithmCode, int score,
                                     int maxScore, int percentage, boolean passed, Instant createdAt) {
}
