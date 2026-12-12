package com.amine.algovisualizer.quiz;

import com.amine.algovisualizer.progress.ProgressPolicy;
import com.amine.algovisualizer.quiz.dto.AttemptSummaryResponse;
import com.amine.algovisualizer.quiz.dto.QuizResponse;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(imports = ProgressPolicy.class)
public interface QuizMapper {

    @Mapping(target = "algorithmCode", source = "algorithm.code")
    @Mapping(target = "questionCount", expression = "java(quiz.getQuestions().size())")
    QuizResponse toResponse(Quiz quiz);

    /** {@code correct} and {@code explanation} are deliberately not part of the public DTOs. */
    @Mapping(target = "type", source = "questionType")
    QuizResponse.Question toResponse(QuizQuestion question);

    QuizResponse.Choice toResponse(QuizChoice choice);

    @Mapping(target = "quizId", source = "quiz.id")
    @Mapping(target = "quizTitle", source = "quiz.title")
    @Mapping(target = "algorithmCode", source = "quiz.algorithm.code")
    @Mapping(target = "percentage", expression = "java(attempt.percentage())")
    @Mapping(target = "passed", expression = "java(ProgressPolicy.isPassing(attempt.percentage()))")
    AttemptSummaryResponse toSummary(QuizAttempt attempt);
}
