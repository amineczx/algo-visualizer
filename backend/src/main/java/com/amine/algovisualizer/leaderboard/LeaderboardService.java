package com.amine.algovisualizer.leaderboard;

import com.amine.algovisualizer.leaderboard.dto.LeaderboardResponse;
import java.time.Clock;
import java.time.Instant;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LeaderboardService {

    public static final int TOP_SIZE = 20;

    private final LeaderboardRepository leaderboardRepository;
    private final Clock clock;

    public LeaderboardService(LeaderboardRepository leaderboardRepository, Clock clock) {
        this.leaderboardRepository = leaderboardRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public LeaderboardResponse top(LeaderboardPeriod period) {
        Instant since = period.since(clock.instant());
        return new LeaderboardResponse(period, since, leaderboardRepository.top(since, TOP_SIZE));
    }
}
