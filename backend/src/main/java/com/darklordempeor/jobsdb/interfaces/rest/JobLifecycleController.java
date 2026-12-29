package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.usecase.employer.JobLifecycleUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import com.darklordempeor.jobsdb.interfaces.dto.response.JobResponse;
import com.darklordempeor.jobsdb.interfaces.mapper.JobResponseAssembler;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.security.Principal;
import java.util.UUID;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/employer/jobs")
@Tag(name = "Job Lifecycle", description = "Clone, renew and manage expiration for employer-owned jobs")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
public class JobLifecycleController {
    private final JobLifecycleUseCase lifecycle;
    private final JobResponseAssembler assembler;

    public JobLifecycleController(JobLifecycleUseCase lifecycle, JobResponseAssembler assembler) {
        this.lifecycle = lifecycle;
        this.assembler = assembler;
    }

    @PostMapping("/{jobId}/clone")
    @Operation(summary = "Clone an owned job into a new DRAFT listing")
    public ApiResponse<JobResponse> cloneJob(Principal principal, @PathVariable UUID jobId) {
        return ApiResponse.success(assembler.toResponse(lifecycle.cloneJob(UUID.fromString(principal.getName()), jobId)), "Job cloned");
    }

    @PostMapping("/{jobId}/renew")
    @Operation(summary = "Renew and activate an owned job with a 1..90 day expiration window")
    public ApiResponse<JobResponse> renewJob(
            Principal principal,
            @PathVariable UUID jobId,
            @RequestParam(defaultValue = "30") int days) {
        return ApiResponse.success(assembler.toResponse(lifecycle.renewJob(UUID.fromString(principal.getName()), jobId, days)), "Job renewed");
    }
}
