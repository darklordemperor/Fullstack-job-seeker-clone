package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.JobReportModels.JobReportView;
import com.darklordempeor.jobsdb.application.usecase.admin.JobReportUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.security.Principal;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class JobReportController {
    private final JobReportUseCase useCase;

    public JobReportController(JobReportUseCase useCase) {
        this.useCase = useCase;
    }

    public record CreateJobReportRequest(@NotBlank String reason, String details) {}

    public record ResolveJobReportRequest(@NotBlank String action, String resolutionNote) {}

    @PostMapping("/api/jobs/{id}/reports")
    public ApiResponse<JobReportView> submit(
            Principal principal,
            @PathVariable UUID id,
            @Valid @RequestBody CreateJobReportRequest request) {
        return ApiResponse.success(
                useCase.submitReport(UUID.fromString(principal.getName()), id, request.reason(), request.details()),
                "Job report submitted");
    }

    @GetMapping("/api/admin/reports")
    public ApiResponse<List<JobReportView>> list(@RequestParam(defaultValue = "OPEN") String status) {
        return ApiResponse.success(useCase.listReports(status), "Job reports loaded");
    }

    @PatchMapping("/api/admin/reports/{id}")
    public ApiResponse<JobReportView> resolve(
            Principal principal,
            @PathVariable UUID id,
            @Valid @RequestBody ResolveJobReportRequest request) {
        return ApiResponse.success(
                useCase.resolveReport(UUID.fromString(principal.getName()), id, request.action(), request.resolutionNote()),
                "Job report resolved");
    }
}
