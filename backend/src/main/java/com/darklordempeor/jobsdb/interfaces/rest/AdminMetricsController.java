package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.AdminMetricsModels.PlatformOverview;
import com.darklordempeor.jobsdb.application.model.RetentionModels.RetentionSummary;
import com.darklordempeor.jobsdb.application.usecase.admin.AdminMetricsUseCase;
import com.darklordempeor.jobsdb.application.usecase.admin.DatabaseRetentionUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.security.Principal;
import java.util.Map;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/metrics")
@Tag(name = "Admin Metrics", description = "Platform health and operational metrics for administrators")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
public class AdminMetricsController {
    private final AdminMetricsUseCase useCase;
    private final DatabaseRetentionUseCase retentionUseCase;

    public AdminMetricsController(AdminMetricsUseCase useCase, DatabaseRetentionUseCase retentionUseCase) {
        this.useCase = useCase;
        this.retentionUseCase = retentionUseCase;
    }

    @GetMapping("/overview")
    @Operation(summary = "Get platform operational overview metrics")
    public ApiResponse<PlatformOverview> overview() {
        return ApiResponse.success(useCase.overview(), "Platform metrics loaded");
    }

    @PostMapping("/recover-stuck-emails")
    @Operation(summary = "Re-queue email outbox entries whose sending lease has expired")
    public ApiResponse<Map<String, Integer>> recoverStuckEmails() {
        return ApiResponse.success(Map.of("requeuedCount", useCase.recoverStuckEmails()), "Stuck emails processed");
    }

    @PostMapping("/test-email")
    @Operation(summary = "Queue a diagnostic test email to the authenticated admin's email address")
    public ApiResponse<Map<String, UUID>> sendTestEmail(Principal principal) {
        UUID outboxId = useCase.queueDiagnosticEmail(UUID.fromString(principal.getName()));
        return ApiResponse.success(Map.of("outboxId", outboxId), "Diagnostic email queued");
    }

    @PostMapping("/retention-cleanup")
    @Operation(summary = "Run database retention cleanup immediately for expired tokens, account actions, and old outbox emails")
    public ApiResponse<RetentionSummary> runRetentionCleanup() {
        return ApiResponse.success(retentionUseCase.runCleanup(), "Database retention cleanup completed");
    }
}
