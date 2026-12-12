package com.amine.algovisualizer.scenario;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * The entity graphs fetch the owner and the algorithm in the same query, avoiding N+1 selects
 * when a page of scenarios is mapped to DTOs.
 */
public interface ScenarioRepository extends JpaRepository<Scenario, Long> {

    @EntityGraph(attributePaths = {"user", "algorithm"})
    Optional<Scenario> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"user", "algorithm"})
    Page<Scenario> findByUserId(UUID userId, Pageable pageable);

    @EntityGraph(attributePaths = {"user", "algorithm"})
    Page<Scenario> findByPublicScenarioTrue(Pageable pageable);

    @EntityGraph(attributePaths = {"user", "algorithm"})
    Page<Scenario> findByPublicScenarioTrueAndAlgorithmCode(AlgorithmCode algorithmCode, Pageable pageable);
}
