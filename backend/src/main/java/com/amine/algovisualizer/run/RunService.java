package com.amine.algovisualizer.run;

import com.amine.algovisualizer.algorithm.Algorithm;
import com.amine.algovisualizer.algorithm.AlgorithmService;
import com.amine.algovisualizer.common.exception.InvalidRequestException;
import com.amine.algovisualizer.common.web.PageResponse;
import com.amine.algovisualizer.progress.ProgressService;
import com.amine.algovisualizer.run.dto.RunRequest;
import com.amine.algovisualizer.run.dto.RunResponse;
import com.amine.algovisualizer.scenario.Scenario;
import com.amine.algovisualizer.scenario.ScenarioService;
import com.amine.algovisualizer.user.UserService;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RunService {

    private final RunRepository runRepository;
    private final AlgorithmService algorithmService;
    private final ScenarioService scenarioService;
    private final UserService userService;
    private final RunMetricsValidator metricsValidator;
    private final RunMapper runMapper;
    private final ProgressService progressService;

    public RunService(RunRepository runRepository, AlgorithmService algorithmService, ScenarioService scenarioService,
                      UserService userService, RunMetricsValidator metricsValidator, RunMapper runMapper,
                      ProgressService progressService) {
        this.runRepository = runRepository;
        this.algorithmService = algorithmService;
        this.scenarioService = scenarioService;
        this.userService = userService;
        this.metricsValidator = metricsValidator;
        this.runMapper = runMapper;
        this.progressService = progressService;
    }

    /**
     * Records a run and, for an authenticated user, updates its progress in the same transaction.
     *
     * @param userId {@code null} for an anonymous visitor
     */
    @Transactional
    public RunResponse record(UUID userId, RunRequest request) {
        Algorithm algorithm = algorithmService.getByCode(request.algorithmCode());
        Scenario scenario = request.scenarioId() == null ? null
                : scenarioService.findVisible(request.scenarioId(), userId)
                        // a private scenario of another user is reported exactly like a missing one
                        .orElseThrow(() -> new InvalidRequestException("scenarioId", "does not exist or is not accessible"));
        metricsValidator.validate(algorithm, request, scenario);

        Run run = new Run();
        run.setUser(userId == null ? null : userService.getUser(userId));
        run.setAlgorithm(algorithm);
        run.setScenario(scenario);
        run.setInputSize(request.inputSize());
        run.setComparisons(request.comparisons());
        run.setSwaps(request.swaps());
        run.setVisitedNodes(request.visitedNodes());
        run.setPathLength(request.pathLength());
        run.setDurationMs(request.durationMs());
        RunResponse response = runMapper.toResponse(runRepository.save(run));
        if (userId != null) {
            progressService.recordRun(userId, algorithm.getId());
        }
        return response;
    }

    @Transactional(readOnly = true)
    public PageResponse<RunResponse> history(UUID userId, Pageable pageable) {
        return PageResponse.of(runRepository.findByUserId(userId, pageable), runMapper::toResponse);
    }
}
