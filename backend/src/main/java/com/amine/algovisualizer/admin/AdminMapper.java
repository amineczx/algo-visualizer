package com.amine.algovisualizer.admin;

import com.amine.algovisualizer.admin.dto.AdminQuizResponse;
import com.amine.algovisualizer.admin.dto.AdminUserResponse;
import com.amine.algovisualizer.quiz.Quiz;
import com.amine.algovisualizer.quiz.QuizChoice;
import com.amine.algovisualizer.quiz.QuizQuestion;
import com.amine.algovisualizer.user.User;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface AdminMapper {

    @Mapping(target = "algorithmCode", source = "algorithm.code")
    AdminQuizResponse toResponse(Quiz quiz);

    @Mapping(target = "type", source = "questionType")
    AdminQuizResponse.Question toResponse(QuizQuestion question);

    AdminQuizResponse.Choice toResponse(QuizChoice choice);

    AdminUserResponse toResponse(User user);
}
