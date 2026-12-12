package com.amine.algovisualizer.quiz.dto;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import com.amine.algovisualizer.progress.dto.ProgressResponse.AlgorithmProgress;
import java.time.Instant;
import java.util.List;

/**
 * Correction of an attempt, computed by the server.
 *
 * @param percentage score / maxScore, rounded down (4/5 = 80 % passes, 79.9 % does not)
 * @param progress   progress on the algorithm after this attempt
 */
public record AttemptResultResponse(Long attemptId, Long quizId, AlgorithmCode algorithmCode, int score, int maxScore,
                                    int percentage, boolean passed, List<QuestionResult> results,
                                    AlgorithmProgress progress, Instant createdAt) {

    /** @param selectedChoiceId omitted when the question was not answered */
    public record QuestionResult(Long questionId, Long selectedChoiceId, Long correctChoiceId, boolean correct,
                                 String explanation) {
    }
}
