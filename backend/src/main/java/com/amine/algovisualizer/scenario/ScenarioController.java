package com.amine.algovisualizer.scenario;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import com.amine.algovisualizer.common.security.CurrentUserId;
import com.amine.algovisualizer.common.security.OptionalCurrentUserId;
import com.amine.algovisualizer.common.web.PageResponse;
import com.amine.algovisualizer.common.web.SortWhitelist;
import com.amine.algovisualizer.scenario.dto.ScenarioRequest;
import com.amine.algovisualizer.scenario.dto.ScenarioResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.UUID;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/scenarios")
@Tag(name = "Scenarios")
public class ScenarioController {

    private static final String[] SORTABLE = {"createdAt", "updatedAt", "title"};

    private final ScenarioService scenarioService;

    public ScenarioController(ScenarioService scenarioService) {
        this.scenarioService = scenarioService;
    }

    @GetMapping
    @Operation(summary = "My scenarios (paginated, size <= 50; sort: createdAt, updatedAt, title)")
    public PageResponse<ScenarioResponse> listMine(
            @CurrentUserId UUID userId,
            @ParameterObject @PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return scenarioService.listMine(userId, SortWhitelist.restrict(pageable, SORTABLE));
    }

    @GetMapping("/public")
    @SecurityRequirements
    @Operation(summary = "Public scenarios of every user (paginated, optional algorithm filter)")
    public PageResponse<ScenarioResponse> listPublic(
            @RequestParam(name = "algorithm", required = false) AlgorithmCode algorithm,
            @ParameterObject @PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return scenarioService.listPublic(algorithm, SortWhitelist.restrict(pageable, SORTABLE));
    }

    @PostMapping
    @Operation(summary = "Save a scenario (array for sorting algorithms, grid for Dijkstra)")
    public ResponseEntity<ScenarioResponse> create(@CurrentUserId UUID userId,
                                                   @Valid @RequestBody ScenarioRequest request) {
        ScenarioResponse created = scenarioService.create(userId, request);
        return ResponseEntity.created(URI.create("/api/scenarios/" + created.id())).body(created);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a scenario: public ones are readable without an account (shareable link); "
            + "a private one is reserved to its owner (401 for a visitor, 403 for another user)")
    public ScenarioResponse get(@OptionalCurrentUserId UUID userId, @PathVariable Long id) {
        return scenarioService.get(userId, id);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Replace a scenario (owner only)")
    public ScenarioResponse update(@CurrentUserId UUID userId, @PathVariable Long id,
                                   @Valid @RequestBody ScenarioRequest request) {
        return scenarioService.update(userId, id, request);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a scenario (owner only); runs that referenced it are kept")
    public ResponseEntity<Void> delete(@CurrentUserId UUID userId, @PathVariable Long id) {
        scenarioService.delete(userId, id);
        return ResponseEntity.noContent().build();
    }
}
