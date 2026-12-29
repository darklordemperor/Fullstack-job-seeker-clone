package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.JobTemplateModels.CreateJobTemplateCommand;
import com.darklordempeor.jobsdb.application.model.JobTemplateModels.JobTemplateView;
import com.darklordempeor.jobsdb.application.usecase.hiring.JobTemplateUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.security.Principal;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/employer/job-templates")
@Tag(name = "Job Templates", description = "Reusable employer job posting templates")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
public class JobTemplateController {
    private final JobTemplateUseCase useCase;

    public JobTemplateController(JobTemplateUseCase useCase) {
        this.useCase = useCase;
    }

    public record JobTemplateRequest(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 255) String title,
            @NotBlank String description,
            @Size(max = 255) String location,
            BigDecimal salaryMin,
            BigDecimal salaryMax,
            @Size(max = 3) String salaryCurrency,
            String employmentType,
            String workMode) {}

    @GetMapping
    @Operation(summary = "List employer's saved job templates")
    public ApiResponse<List<JobTemplateView>> list(Principal principal) {
        return ApiResponse.success(useCase.list(UUID.fromString(principal.getName())), "Templates loaded");
    }

    @PostMapping
    @Operation(summary = "Save a reusable job template")
    public ApiResponse<JobTemplateView> create(Principal principal, @Valid @RequestBody JobTemplateRequest req) {
        return ApiResponse.success(
                useCase.create(UUID.fromString(principal.getName()), new CreateJobTemplateCommand(
                        req.name(), req.title(), req.description(), req.location(),
                        req.salaryMin(), req.salaryMax(), req.salaryCurrency(), req.employmentType(), req.workMode())),
                "Template saved");
    }

    @DeleteMapping("/{templateId}")
    @Operation(summary = "Delete an employer job template")
    public ApiResponse<Void> delete(Principal principal, @PathVariable UUID templateId) {
        useCase.delete(UUID.fromString(principal.getName()), templateId);
        return ApiResponse.success(null, "Template deleted");
    }
}
