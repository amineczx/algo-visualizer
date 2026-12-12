package com.amine.algovisualizer.run;

import com.amine.algovisualizer.common.security.CurrentUserId;
import com.amine.algovisualizer.common.security.OptionalCurrentUserId;
import com.amine.algovisualizer.common.web.PageResponse;
import com.amine.algovisualizer.common.web.SortWhitelist;
import com.amine.algovisualizer.run.dto.RunRequest;
import com.amine.algovisualizer.run.dto.RunResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/runs")
@Tag(name = "Runs")
public class RunController {

    private final RunService runService;

    public RunController(RunService runService) {
        this.runService = runService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Record the metrics of a run; open to visitors, linked to the account when a token is sent")
    public RunResponse record(@OptionalCurrentUserId UUID userId, @Valid @RequestBody RunRequest request) {
        return runService.record(userId, request);
    }

    @GetMapping("/me")
    @Operation(summary = "My run history (paginated; sort: createdAt, durationMs, inputSize)")
    public PageResponse<RunResponse> history(
            @CurrentUserId UUID userId,
            @ParameterObject @PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return runService.history(userId, SortWhitelist.restrict(pageable, "createdAt", "durationMs", "inputSize"));
    }
}
