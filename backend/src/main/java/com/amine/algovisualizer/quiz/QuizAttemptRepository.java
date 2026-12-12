package com.amine.algovisualizer.quiz;

import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuizAttemptRepository extends JpaRepository<QuizAttempt, Long> {

    @EntityGraph(attributePaths = {"quiz", "quiz.algorithm"})
    Page<QuizAttempt> findByUserId(UUID userId, Pageable pageable);
}
