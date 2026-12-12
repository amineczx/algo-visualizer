package com.amine.algovisualizer.run;

import com.amine.algovisualizer.algorithm.Algorithm;
import com.amine.algovisualizer.scenario.Scenario;
import com.amine.algovisualizer.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

/**
 * Metrics of one algorithm execution. The animation runs in the browser, which then reports
 * what it counted. Sorting runs fill {@code swaps}; pathfinding runs fill {@code visitedNodes}
 * and {@code pathLength} ({@code null} when no path exists).
 */
@Entity
@Table(name = "runs")
@Getter
@Setter
@NoArgsConstructor
public class Run {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** {@code null} for an anonymous visitor. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "algorithm_id", nullable = false)
    private Algorithm algorithm;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "scenario_id")
    private Scenario scenario;

    @Column(name = "input_size", nullable = false)
    private int inputSize;

    @Column(nullable = false)
    private long comparisons;

    private Long swaps;

    @Column(name = "visited_nodes")
    private Integer visitedNodes;

    @Column(name = "path_length")
    private Integer pathLength;

    @Column(name = "duration_ms", nullable = false)
    private long durationMs;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
}
