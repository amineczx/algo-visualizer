package com.amine.algovisualizer.quiz;

import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuizQuestionRepository extends JpaRepository<QuizQuestion, Long> {

    @EntityGraph(attributePaths = {"quiz", "choices"})
    Optional<QuizQuestion> findWithChoicesById(Long id);
}
