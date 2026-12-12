package com.amine.algovisualizer.algorithm;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AlgorithmRepository extends JpaRepository<Algorithm, Long> {

    Optional<Algorithm> findByCode(AlgorithmCode code);

    List<Algorithm> findAllByOrderByIdAsc();
}
