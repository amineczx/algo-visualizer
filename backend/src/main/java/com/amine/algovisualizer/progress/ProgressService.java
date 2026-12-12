package com.amine.algovisualizer.progress;

import com.amine.algovisualizer.algorithm.Algorithm;
import com.amine.algovisualizer.algorithm.AlgorithmRepository;
import com.amine.algovisualizer.progress.dto.ProgressResponse;
import com.amine.algovisualizer.progress.dto.ProgressResponse.AlgorithmProgress;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProgressService {

    private final UserProgressRepository progressRepository;
    private final AlgorithmRepository algorithmRepository;

    public ProgressService(UserProgressRepository progressRepository, AlgorithmRepository algorithmRepository) {
        this.progressRepository = progressRepository;
        this.algorithmRepository = algorithmRepository;
    }

    /**
     * {@code MANDATORY}: must join the transaction that saves the run. If the progress update fails,
     * the run is rolled back too, so the counters can never drift from the actual runs.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void recordRun(UUID userId, Long algorithmId) {
        progressRepository.recordRun(userId, algorithmId, ProgressPolicy.REQUIRED_RUNS, ProgressPolicy.PASSING_SCORE);
    }

    /** {@code MANDATORY}: same transaction as the quiz attempt. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void recordQuizScore(UUID userId, Long algorithmId, int percentage) {
        progressRepository.recordQuizScore(userId, algorithmId, percentage, ProgressPolicy.REQUIRED_RUNS,
                ProgressPolicy.PASSING_SCORE);
    }

    @Transactional(readOnly = true)
    public ProgressResponse getProgress(UUID userId) {
        Map<Long, UserProgress> byAlgorithm = progressRepository.findByUserId(userId).stream()
                .collect(Collectors.toMap(UserProgress::getAlgorithmId, Function.identity()));
        List<AlgorithmProgress> algorithms = algorithmRepository.findAllByOrderByIdAsc().stream()
                .map(algorithm -> toAlgorithmProgress(algorithm, byAlgorithm.get(algorithm.getId())))
                .toList();

        int completed = (int) algorithms.stream().filter(AlgorithmProgress::completed).count();
        int overall = algorithms.isEmpty() ? 0
                : algorithms.stream().mapToInt(AlgorithmProgress::completionPercentage).sum() / algorithms.size();
        return new ProgressResponse(overall, completed, algorithms.size(), algorithms);
    }

    @Transactional(readOnly = true)
    public AlgorithmProgress getAlgorithmProgress(UUID userId, Algorithm algorithm) {
        return toAlgorithmProgress(algorithm,
                progressRepository.findByUserIdAndAlgorithmId(userId, algorithm.getId()).orElse(null));
    }

    private static AlgorithmProgress toAlgorithmProgress(Algorithm algorithm, UserProgress progress) {
        int runs = progress == null ? 0 : progress.getRunsCount();
        Integer best = progress == null ? null : progress.getBestQuizScore();
        boolean completed = progress != null && progress.isCompleted();
        return new AlgorithmProgress(algorithm.getCode(), algorithm.getName(), runs, ProgressPolicy.REQUIRED_RUNS,
                best, ProgressPolicy.PASSING_SCORE, completed,
                completed ? 100 : ProgressPolicy.completionPercentage(runs, best),
                progress == null ? null : progress.getLastActivityAt());
    }
}
