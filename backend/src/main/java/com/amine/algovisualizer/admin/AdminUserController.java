package com.amine.algovisualizer.admin;

import com.amine.algovisualizer.admin.dto.AdminUserResponse;
import com.amine.algovisualizer.admin.dto.EnabledRequest;
import com.amine.algovisualizer.common.security.CurrentUserId;
import com.amine.algovisualizer.common.web.PageResponse;
import com.amine.algovisualizer.common.web.SortWhitelist;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin - users", description = "Account management (ADMIN role)")
public class AdminUserController {

    private final AdminUserService service;

    public AdminUserController(AdminUserService service) {
        this.service = service;
    }

    @GetMapping
    public PageResponse<AdminUserResponse> list(
            @ParameterObject @PageableDefault(sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return service.list(SortWhitelist.restrict(pageable, "createdAt", "email", "username"));
    }

    @PatchMapping("/{id}/enabled")
    @Operation(summary = "Enable or disable an account; disabling revokes its refresh tokens")
    public AdminUserResponse setEnabled(@CurrentUserId UUID adminId,
                                        @PathVariable UUID id, @Valid @RequestBody EnabledRequest request) {
        return service.setEnabled(adminId, id, request.enabled());
    }
}
