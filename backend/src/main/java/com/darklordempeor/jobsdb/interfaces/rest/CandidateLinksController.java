package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.CandidateLinksModels.CandidateLinksView;
import com.darklordempeor.jobsdb.application.model.CandidateLinksModels.UpdateCandidateLinksCommand;
import com.darklordempeor.jobsdb.application.usecase.hiring.CandidateLinksUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.security.Principal;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/job-seeker/links")
@Tag(name = "Candidate Links", description = "Candidate portfolio, GitHub, and LinkedIn profile links")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
public class CandidateLinksController {
    private final CandidateLinksUseCase useCase;

    public CandidateLinksController(CandidateLinksUseCase useCase) {
        this.useCase = useCase;
    }

    public record CandidateLinksRequest(
            @Size(max = 500) String portfolioUrl,
            @Size(max = 500) String githubUrl,
            @Size(max = 500) String linkedinUrl) {}

    @GetMapping
    @Operation(summary = "Get the candidate's portfolio, GitHub, and LinkedIn links")
    public ApiResponse<CandidateLinksView> get(Principal principal) {
        return ApiResponse.success(useCase.get(UUID.fromString(principal.getName())), "Links loaded");
    }

    @PutMapping
    @Operation(summary = "Update the candidate's portfolio, GitHub, and LinkedIn links")
    public ApiResponse<CandidateLinksView> update(Principal principal, @Valid @RequestBody CandidateLinksRequest request) {
        return ApiResponse.success(
                useCase.update(UUID.fromString(principal.getName()),
                        new UpdateCandidateLinksCommand(request.portfolioUrl(), request.githubUrl(), request.linkedinUrl())),
                "Links saved");
    }
}
