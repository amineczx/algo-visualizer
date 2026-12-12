package com.amine.algovisualizer.run;

import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RunRepository extends JpaRepository<Run, Long> {

    @EntityGraph(attributePaths = "algorithm")
    Page<Run> findByUserId(UUID userId, Pageable pageable);
}
