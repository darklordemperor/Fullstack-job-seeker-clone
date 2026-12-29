package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.JobInsightsModels.SalaryInsights;
import com.darklordempeor.jobsdb.application.model.JobInsightsModels.SimilarJobSummary;
import com.darklordempeor.jobsdb.application.usecase.employer.JobInsightsUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/jobs")
@SecurityRequirements
public class JobInsightsController {
    private final JobInsightsUseCase useCase;

    public JobInsightsController(JobInsightsUseCase useCase) {
        this.useCase = useCase;
    }

    @GetMapping("/{id}/salary-insights")
    @Operation(summary = "Get market salary benchmark for an active job")
    public ApiResponse<SalaryInsights> salaryInsights(@PathVariable UUID id) {
        return ApiResponse.success(useCase.salaryInsights(id), "Salary insights loaded");
    }

    @GetMapping("/{id}/similar")
    @Operation(summary = "Get similar active jobs matching arrangement or location")
    public ApiResponse<List<SimilarJobSummary>> similarJobs(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "4") int limit) {
        return ApiResponse.success(useCase.similarJobs(id, limit), "Similar jobs loaded");
    }
}
