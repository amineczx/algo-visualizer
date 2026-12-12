package com.amine.algovisualizer.quiz;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import com.amine.algovisualizer.common.security.CurrentUserId;
import com.amine.algovisualizer.common.web.PageResponse;
import com.amine.algovisualizer.common.web.SortWhitelist;
import com.amine.algovisualizer.quiz.dto.AttemptRequest;
import com.amine.algovisualizer.quiz.dto.AttemptResultResponse;
import com.amine.algovisualizer.quiz.dto.AttemptSummaryResponse;
import com.amine.algovisualizer.quiz.dto.QuizResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/quizzes")
@Tag(name = "Quizzes")
public class QuizController {

    private final QuizService quizService;
    private final QuizAttemptService attemptService;

    public QuizController(QuizService quizService, QuizAttemptService attemptService) {
        this.quizService = quizService;
        this.attemptService = attemptService;
    }

    @GetMapping
    @SecurityRequirements
    @Operation(summary = "Quizzes with their questions, without the correct answers (paginated, optional algorithm filter)")
    public PageResponse<QuizResponse> list(
            @RequestParam(name = "algorithm", required = false) AlgorithmCode algorithm,
            @ParameterObject @PageableDefault(sort = "id", direction = Sort.Direction.ASC) Pageable pageable) {
        return quizService.list(algorithm, SortWhitelist.restrict(pageable, "id", "title", "createdAt"));
    }

    @GetMapping("/{id}")
    @SecurityRequirements
    @Operation(summary = "One quiz, without the correct answers")
    public QuizResponse get(@PathVariable Long id) {
        return quizService.get(id);
    }

    @PostMapping("/{id}/attempts")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Submit answers: server-side correction, score, explanation per question, updated progress")
    public AttemptResultResponse submit(@CurrentUserId UUID userId, @PathVariable Long id,
                                        @Valid @RequestBody AttemptRequest request) {
        return attemptService.submit(userId, id, request);
    }

    @GetMapping("/attempts/me")
    @Operation(summary = "My quiz attempts (paginated; sort: createdAt, score)")
    public PageResponse<AttemptSummaryResponse> myAttempts(
            @CurrentUserId UUID userId,
            @ParameterObject @PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return attemptService.history(userId, SortWhitelist.restrict(pageable, "createdAt", "score"));
    }
}
