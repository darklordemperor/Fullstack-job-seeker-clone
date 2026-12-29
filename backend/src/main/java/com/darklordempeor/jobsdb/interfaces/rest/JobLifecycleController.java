package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.usecase.employer.JobLifecycleUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import com.darklordempeor.jobsdb.interfaces.dto.response.JobResponse;
import com.darklordempeor.jobsdb.interfaces.mapper.JobResponseAssembler;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.security.Principal;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Job Lifecycle", description = "Clone, renew and manage expiration for employer-owned jobs")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
public class JobLifecycleController {
    private final JobLifecycleUseCase lifecycle;
    private final JobResponseAssembler assembler;

    public JobLifecycleController(JobLifecycleUseCase lifecycle, JobResponseAssembler assembler) {
        this.lifecycle = lifecycle;
        this.assembler = assembler;
    }

    @PostMapping("/api/employer/jobs/{jobId}/clone")
    @Operation(summary = "Clone an owned job into a new DRAFT listing")
    public ApiResponse<JobResponse> cloneJob(Principal principal, @PathVariable UUID jobId) {
        return ApiResponse.success(assembler.toResponse(lifecycle.cloneJob(UUID.fromString(principal.getName()), jobId)), "Job cloned");
    }

    @PostMapping("/api/employer/jobs/{jobId}/renew")
    @Operation(summary = "Renew and activate an owned job with a 1..90 day expiration window")
    public ApiResponse<JobResponse> renewJob(
            Principal principal,
            @PathVariable UUID jobId,
            @RequestParam(defaultValue = "30") int days) {
        return ApiResponse.success(assembler.toResponse(lifecycle.renewJob(UUID.fromString(principal.getName()), jobId, days)), "Job renewed");
    }

    @GetMapping("/api/employer/jobs/expiring-soon")
    @Operation(summary = "List IDs of employer's active jobs expiring within 1..30 days")
    public ApiResponse<List<UUID>> expiringSoon(
            Principal principal,
            @RequestParam(defaultValue = "7") int days) {
        return ApiResponse.success(
                lifecycle.listExpiringSoonJobIds(UUID.fromString(principal.getName()), days),
                "Expiring jobs loaded");
    }

    @GetMapping("/api/employer/jobs/{jobId}/expiration")
    @Operation(summary = "Check the expiration timestamp of an owned job")
    public ApiResponse<Map<String, Object>> getExpiration(Principal principal, @PathVariable UUID jobId) {
        Instant expiresAt = lifecycle.getExpiration(UUID.fromString(principal.getName()), jobId).orElse(null);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("jobId", jobId);
        body.put("expiresAt", expiresAt);
        return ApiResponse.success(body, "Job expiration loaded");
    }

    @PostMapping("/api/admin/jobs/expire-overdue")
    @Operation(summary = "Immediately close all active jobs past their expiration timestamp")
    public ApiResponse<Map<String, Integer>> expireOverdue() {
        int closed = lifecycle.closeExpiredJobs();
        return ApiResponse.success(Map.of("closedCount", closed), "Expired jobs processed");
    }
}
