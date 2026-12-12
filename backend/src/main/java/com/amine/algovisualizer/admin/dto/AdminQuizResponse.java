package com.amine.algovisualizer.admin.dto;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import com.amine.algovisualizer.quiz.QuestionType;
import java.time.Instant;
import java.util.List;

/** Full view of a quiz for administrators, correct answers and explanations included. */
public record AdminQuizResponse(Long id, AlgorithmCode algorithmCode, String title, String description,
                                List<Question> questions, Instant createdAt, Instant updatedAt) {

    public record Question(Long id, int position, QuestionType type, String prompt, String explanation,
                           List<Choice> choices) {
    }

    public record Choice(Long id, int position, String label, boolean correct) {
    }
}
