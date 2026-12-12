package com.amine.algovisualizer.scenario;

import com.amine.algovisualizer.algorithm.Algorithm;
import com.amine.algovisualizer.algorithm.AlgorithmCode;
import com.amine.algovisualizer.algorithm.AlgorithmService;
import com.amine.algovisualizer.common.exception.ForbiddenException;
import com.amine.algovisualizer.common.exception.UnauthorizedException;
import com.amine.algovisualizer.common.exception.ResourceNotFoundException;
import com.amine.algovisualizer.common.web.PageResponse;
import com.amine.algovisualizer.scenario.dto.ScenarioRequest;
import com.amine.algovisualizer.scenario.dto.ScenarioResponse;
import com.amine.algovisualizer.user.UserService;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ScenarioService {

    private final ScenarioRepository scenarioRepository;
    private final AlgorithmService algorithmService;
    private final UserService userService;
    private final ScenarioInputValidator inputValidator;
    private final ScenarioMapper scenarioMapper;

    public ScenarioService(ScenarioRepository scenarioRepository, AlgorithmService algorithmService,
                           UserService userService, ScenarioInputValidator inputValidator,
                           ScenarioMapper scenarioMapper) {
        this.scenarioRepository = scenarioRepository;
        this.algorithmService = algorithmService;
        this.userService = userService;
        this.inputValidator = inputValidator;
        this.scenarioMapper = scenarioMapper;
    }

    @Transactional
    public ScenarioResponse create(UUID userId, ScenarioRequest request) {
        Scenario scenario = new Scenario();
        scenario.setUser(userService.getUser(userId));
        apply(scenario, request);
        return scenarioMapper.toResponse(scenarioRepository.save(scenario));
    }

    /** The owner can read its scenarios; anyone can read a public one; otherwise 403. */
    @Transactional(readOnly = true)
    /** @param userId null for a visitor */
    public ScenarioResponse get(UUID userId, Long id) {
        Scenario scenario = find(id);
        if (!scenario.isVisibleTo(userId) && userId == null) {
            throw new UnauthorizedException("Sign in to view this private scenario");
        }
        if (!scenario.isVisibleTo(userId)) {
            throw new ForbiddenException("This scenario is private");
        }
        return scenarioMapper.toResponse(scenario);
    }

    @Transactional(readOnly = true)
    public PageResponse<ScenarioResponse> listMine(UUID userId, Pageable pageable) {
        return PageResponse.of(scenarioRepository.findByUserId(userId, pageable), scenarioMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public PageResponse<ScenarioResponse> listPublic(AlgorithmCode algorithmCode, Pageable pageable) {
        Page<Scenario> page = algorithmCode == null
                ? scenarioRepository.findByPublicScenarioTrue(pageable)
                : scenarioRepository.findByPublicScenarioTrueAndAlgorithmCode(algorithmCode, pageable);
        return PageResponse.of(page, scenarioMapper::toResponse);
    }

    @Transactional
    public ScenarioResponse update(UUID userId, Long id, ScenarioRequest request) {
        Scenario scenario = findOwned(userId, id);
        apply(scenario, request);
        // flush so that updated_at is refreshed before building the response
        return scenarioMapper.toResponse(scenarioRepository.saveAndFlush(scenario));
    }

    @Transactional
    public void delete(UUID userId, Long id) {
        scenarioRepository.delete(findOwned(userId, id));
    }

    /** Used by runs: a scenario is usable if it exists and is visible to the caller (maybe anonymous). */
    @Transactional(readOnly = true)
    public Optional<Scenario> findVisible(Long id, UUID userIdOrNull) {
        return scenarioRepository.findWithDetailsById(id).filter(s -> s.isVisibleTo(userIdOrNull));
    }

    private void apply(Scenario scenario, ScenarioRequest request) {
        Algorithm algorithm = algorithmService.getByCode(request.algorithmCode());
        JsonNode inputData = inputValidator.validate(algorithm, request.inputType(), request.inputData());
        scenario.setAlgorithm(algorithm);
        scenario.setTitle(request.title().trim());
        scenario.setInputType(request.inputType());
        scenario.setInputData(inputData);
        scenario.setPublicScenario(Boolean.TRUE.equals(request.isPublic()));
    }

    private Scenario find(Long id) {
        return scenarioRepository.findWithDetailsById(id).orElseThrow(() -> ResourceNotFoundException.of("Scenario", id));
    }

    private Scenario findOwned(UUID userId, Long id) {
        Scenario scenario = find(id);
        if (!scenario.isOwnedBy(userId)) {
            throw new ForbiddenException("Only the owner can modify this scenario");
        }
        return scenario;
    }
}
