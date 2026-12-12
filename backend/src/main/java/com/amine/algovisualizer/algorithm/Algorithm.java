package com.amine.algovisualizer.algorithm;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Immutable;

/**
 * Catalogue entry. Reference data inserted by the V2 migration: read-only for the application,
 * hence {@link Immutable} (Hibernate never tracks changes nor issues updates).
 */
@Entity
@Table(name = "algorithms")
@Immutable
@Getter
@NoArgsConstructor
public class Algorithm {

    @Id
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, unique = true, length = 30)
    private AlgorithmCode code;

    @Column(nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AlgorithmCategory category;

    @Column(name = "time_complexity_best", nullable = false, length = 30)
    private String timeComplexityBest;

    @Column(name = "time_complexity_avg", nullable = false, length = 30)
    private String timeComplexityAvg;

    @Column(name = "time_complexity_worst", nullable = false, length = 30)
    private String timeComplexityWorst;

    @Column(name = "space_complexity", nullable = false, length = 30)
    private String spaceComplexity;

    /** {@code null} for pathfinding algorithms, where stability is meaningless. */
    private Boolean stable;

    @Column(nullable = false, columnDefinition = "text")
    private String description;
}
