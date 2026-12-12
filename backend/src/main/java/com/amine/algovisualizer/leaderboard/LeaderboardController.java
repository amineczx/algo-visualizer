package com.amine.algovisualizer.leaderboard;

import com.amine.algovisualizer.leaderboard.dto.LeaderboardResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Public top 20 (a fixed-size ranking, hence not paginated). */
@RestController
@RequestMapping("/api/leaderboard")
@Tag(name = "Leaderboard")
@SecurityRequirements
public class LeaderboardController {

    private final LeaderboardService leaderboardService;

    public LeaderboardController(LeaderboardService leaderboardService) {
        this.leaderboardService = leaderboardService;
    }

    @GetMapping
    @Operation(summary = "Top 20 by sum of best quiz scores; period WEEK (7 days), MONTH (30 days) or ALL")
    public LeaderboardResponse top(@RequestParam(defaultValue = "ALL") LeaderboardPeriod period) {
        return leaderboardService.top(period);
    }
}
