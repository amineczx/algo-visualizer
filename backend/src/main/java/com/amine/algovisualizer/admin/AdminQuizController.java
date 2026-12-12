package com.amine.algovisualizer.admin;

import com.amine.algovisualizer.admin.dto.AdminChoiceRequest;
import com.amine.algovisualizer.admin.dto.AdminQuestionRequest;
import com.amine.algovisualizer.admin.dto.AdminQuizRequest;
import com.amine.algovisualizer.admin.dto.AdminQuizResponse;
import com.amine.algovisualizer.common.web.PageResponse;
import com.amine.algovisualizer.common.web.SortWhitelist;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin - quizzes", description = "Quiz authoring (ADMIN role)")
public class AdminQuizController {

    private final AdminQuizService service;

    public AdminQuizController(AdminQuizService service) {
        this.service = service;
    }

    @GetMapping("/quizzes")
    @Operation(summary = "List quizzes with their correct answers")
    public PageResponse<AdminQuizResponse> list(
            @ParameterObject @PageableDefault(sort = "id", direction = Sort.Direction.ASC) Pageable pageable) {
        return service.list(SortWhitelist.restrict(pageable, "id", "title", "createdAt", "updatedAt"));
    }

    @GetMapping("/quizzes/{id}")
    public AdminQuizResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping("/quizzes")
    public ResponseEntity<AdminQuizResponse> create(@Valid @RequestBody AdminQuizRequest request) {
        AdminQuizResponse created = service.create(request);
        return ResponseEntity.created(URI.create("/api/admin/quizzes/" + created.id())).body(created);
    }

    @PutMapping("/quizzes/{id}")
    public AdminQuizResponse update(@PathVariable Long id, @Valid @RequestBody AdminQuizRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/quizzes/{id}")
    @Operation(summary = "Delete a quiz, its questions and its attempts")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/quizzes/{id}/questions")
    @Operation(summary = "Add a question with 2 to 6 choices, exactly one correct")
    public ResponseEntity<AdminQuizResponse.Question> addQuestion(@PathVariable Long id,
                                                                  @Valid @RequestBody AdminQuestionRequest request) {
        AdminQuizResponse.Question created = service.addQuestion(id, request);
        return ResponseEntity.created(URI.create("/api/admin/quizzes/" + id)).body(created);
    }

    @PutMapping("/questions/{id}")
    @Operation(summary = "Replace a question and all its choices")
    public AdminQuizResponse.Question updateQuestion(@PathVariable Long id,
                                                     @Valid @RequestBody AdminQuestionRequest request) {
        return service.updateQuestion(id, request);
    }

    @DeleteMapping("/questions/{id}")
    public ResponseEntity<Void> deleteQuestion(@PathVariable Long id) {
        service.deleteQuestion(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/questions/{id}/choices")
    @Operation(summary = "Add a choice; correct=true makes it the only correct choice")
    public ResponseEntity<AdminQuizResponse.Question> addChoice(@PathVariable Long id,
                                                                @Valid @RequestBody AdminChoiceRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.addChoice(id, request));
    }

    @PutMapping("/choices/{id}")
    @Operation(summary = "Update a choice; correct=true moves the correct answer to it")
    public AdminQuizResponse.Question updateChoice(@PathVariable Long id,
                                                   @Valid @RequestBody AdminChoiceRequest request) {
        return service.updateChoice(id, request);
    }

    @DeleteMapping("/choices/{id}")
    @Operation(summary = "Delete a wrong choice (a question keeps at least 2 choices)")
    public ResponseEntity<Void> deleteChoice(@PathVariable Long id) {
        service.deleteChoice(id);
        return ResponseEntity.noContent().build();
    }
}
