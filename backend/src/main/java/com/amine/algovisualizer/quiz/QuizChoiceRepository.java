package com.amine.algovisualizer.quiz;

import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuizChoiceRepository extends JpaRepository<QuizChoice, Long> {

    @EntityGraph(attributePaths = {"question", "question.choices"})
    Optional<QuizChoice> findWithQuestionById(Long id);
}
