package com.amine.algovisualizer.run;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import com.amine.algovisualizer.run.dto.AlgorithmStatsResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Public statistics. Not paginated: at most 6 algorithms x 7 size ranges. */
@RestController
@RequestMapping("/api/stats")
@Tag(name = "Statistics")
@SecurityRequirements
public class StatsController {

    private final StatsService statsService;

    public StatsController(StatsService statsService) {
        this.statsService = statsService;
    }

    @GetMapping("/algorithms")
    @Operation(summary = "Average comparisons, swaps and duration per algorithm and input size range")
    public List<AlgorithmStatsResponse> algorithmStats(
            @RequestParam(name = "algorithm", required = false) AlgorithmCode algorithm) {
        return statsService.algorithmStats(algorithm);
    }
}
