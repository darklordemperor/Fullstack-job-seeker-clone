package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.ScorecardSummaryModels.ApplicationScorecardSummary;
import com.darklordempeor.jobsdb.application.usecase.interview.ApplicationScorecardSummaryUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.security.Principal;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/employer/applications/{applicationId}/scorecard-summary")
@Tag(name = "Interview scorecards", description = "Aggregated scorecard summary per application for the owning employer")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
public class ScorecardSummaryController {
    private final ApplicationScorecardSummaryUseCase useCase;

    public ScorecardSummaryController(ApplicationScorecardSummaryUseCase useCase) {
        this.useCase = useCase;
    }

    @GetMapping
    @Operation(summary = "Get aggregated scorecard rating averages across interview rounds for an application")
    public ApiResponse<ApplicationScorecardSummary> summary(Principal principal, @PathVariable UUID applicationId) {
        return ApiResponse.success(
                useCase.summarize(UUID.fromString(principal.getName()), applicationId),
                "Scorecard summary loaded");
    }
}
