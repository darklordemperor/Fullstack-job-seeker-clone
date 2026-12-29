package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.AdminAuditModels;
import com.darklordempeor.jobsdb.application.model.HiringModels;
import com.darklordempeor.jobsdb.application.usecase.admin.AdminAuditUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@Tag(name = "Admin Audit & Health", description = "Admin-only audit log explorer and mail outbox health summary")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
public class AdminAuditController {
    private final AdminAuditUseCase useCase;

    public AdminAuditController(AdminAuditUseCase useCase) {
        this.useCase = useCase;
    }

    @GetMapping("/audit-logs")
    @Operation(summary = "Page through admin moderation audit logs with optional action filter")
    public ApiResponse<HiringModels.Page<AdminAuditModels.AuditEntry>> auditLogs(
            @RequestParam(required = false) String action,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.success(useCase.listAuditLogs(action, page, size), "Audit logs loaded");
    }

    @GetMapping("/system-health")
    @Operation(summary = "Return mail outbox pending/failed counts and audit event totals")
    public ApiResponse<AdminAuditModels.SystemHealthSummary> systemHealth() {
        return ApiResponse.success(useCase.systemHealth(), "System health loaded");
    }
}
