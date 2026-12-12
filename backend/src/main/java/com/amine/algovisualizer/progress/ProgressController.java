package com.amine.algovisualizer.progress;

import com.amine.algovisualizer.common.security.CurrentUserId;
import com.amine.algovisualizer.progress.dto.ProgressResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/progress")
@Tag(name = "Progress")
public class ProgressController {

    private final ProgressService progressService;

    public ProgressController(ProgressService progressService) {
        this.progressService = progressService;
    }

    @GetMapping("/me")
    @Operation(summary = "Completion percentage per algorithm (3 runs + a quiz passed with 80 % or more)")
    public ProgressResponse myProgress(@CurrentUserId UUID userId) {
        return progressService.getProgress(userId);
    }
}
