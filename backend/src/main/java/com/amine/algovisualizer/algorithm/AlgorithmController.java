package com.amine.algovisualizer.algorithm;

import com.amine.algovisualizer.algorithm.dto.AlgorithmResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Duration;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public, read-only catalogue. The list is not paginated: it is bounded reference data (6 entries).
 * It changes only with a migration, so clients and proxies may cache it for an hour.
 */
@RestController
@RequestMapping("/api/algorithms")
@Tag(name = "Algorithms")
@SecurityRequirements
public class AlgorithmController {

    private static final CacheControl CACHE = CacheControl.maxAge(Duration.ofHours(1)).cachePublic();

    private final AlgorithmService algorithmService;

    public AlgorithmController(AlgorithmService algorithmService) {
        this.algorithmService = algorithmService;
    }

    @GetMapping
    @Operation(summary = "List the algorithms with their complexities")
    public ResponseEntity<List<AlgorithmResponse>> findAll() {
        return ResponseEntity.ok().cacheControl(CACHE).body(algorithmService.findAll());
    }

    @GetMapping("/{code}")
    @Operation(summary = "Get one algorithm by code, e.g. QUICK_SORT (404 if unknown)")
    public ResponseEntity<AlgorithmResponse> findByCode(@PathVariable String code) {
        return ResponseEntity.ok().cacheControl(CACHE).body(algorithmService.findByCode(code));
    }
}
