package com.amine.algovisualizer.run;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import com.amine.algovisualizer.run.dto.AlgorithmStatsResponse;
import com.amine.algovisualizer.run.dto.AlgorithmStatsResponse.SizeRangeStats;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StatsService {

    private final StatsRepository statsRepository;

    public StatsService(StatsRepository statsRepository) {
        this.statsRepository = statsRepository;
    }

    /**
     * Every number comes from SQL; this method only nests the flat rows under their algorithm
     * (the rows are already ordered by algorithm then by size).
     */
    @Transactional(readOnly = true)
    public List<AlgorithmStatsResponse> algorithmStats(AlgorithmCode codeOrNull) {
        Map<AlgorithmCode, List<StatsRepository.Row>> byAlgorithm = new LinkedHashMap<>();
        for (StatsRepository.Row row : statsRepository.averagesBySizeRange(codeOrNull)) {
            byAlgorithm.computeIfAbsent(row.algorithmCode(), code -> new ArrayList<>()).add(row);
        }
        return byAlgorithm.entrySet().stream()
                .map(entry -> new AlgorithmStatsResponse(entry.getKey(), entry.getValue().getFirst().totalRuns(),
                        entry.getValue().stream().map(StatsService::toSizeRange).toList()))
                .toList();
    }

    private static SizeRangeStats toSizeRange(StatsRepository.Row row) {
        return new SizeRangeStats(row.sizeRange(), row.minSize(), row.maxSize(), row.runsCount(),
                row.avgComparisons(), row.avgSwaps(), row.avgVisitedNodes(), row.avgPathLength(), row.avgDurationMs());
    }
}
