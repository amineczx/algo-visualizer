package com.amine.algovisualizer.quiz;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Questions and choices are lazy collections loaded in batches
 * ({@code hibernate.default_batch_fetch_size}): a page of quizzes costs a constant number of
 * queries instead of one per quiz and per question.
 */
public interface QuizRepository extends JpaRepository<Quiz, Long> {

    @EntityGraph(attributePaths = "algorithm")
    Page<Quiz> findAllBy(Pageable pageable);

    @EntityGraph(attributePaths = "algorithm")
    Page<Quiz> findByAlgorithmCode(AlgorithmCode algorithmCode, Pageable pageable);

    @EntityGraph(attributePaths = "algorithm")
    Optional<Quiz> findWithAlgorithmById(Long id);
}
