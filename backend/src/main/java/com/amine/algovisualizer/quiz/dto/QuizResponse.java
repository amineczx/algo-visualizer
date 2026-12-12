package com.amine.algovisualizer.quiz.dto;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import com.amine.algovisualizer.quiz.QuestionType;
import java.util.List;

/**
 * Public view of a quiz: neither the correct choices nor the explanations are included,
 * they are only revealed by the correction of an attempt.
 */
public record QuizResponse(Long id, AlgorithmCode algorithmCode, String title, String description, int questionCount,
                           List<Question> questions) {

    public record Question(Long id, int position, QuestionType type, String prompt, List<Choice> choices) {
    }

    public record Choice(Long id, int position, String label) {
    }
}
