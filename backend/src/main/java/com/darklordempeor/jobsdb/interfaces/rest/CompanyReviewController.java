package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.CompanyReviewModels.CompanyReviewItem;
import com.darklordempeor.jobsdb.application.model.CompanyReviewModels.CompanyReviewsSummary;
import com.darklordempeor.jobsdb.application.usecase.company.CompanyReviewUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import java.security.Principal;
import java.util.UUID;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CompanyReviewController {
    private final CompanyReviewUseCase useCase;

    public CompanyReviewController(CompanyReviewUseCase useCase) {
        this.useCase = useCase;
    }

    public record SaveCompanyReviewRequest(
            @Min(1) @Max(5) int rating,
            @NotBlank String title,
            String pros,
            String cons) {}

    @GetMapping("/api/companies/{employerId}/reviews")
    public ApiResponse<CompanyReviewsSummary> list(@PathVariable UUID employerId, Principal principal) {
        UUID viewerId = principal == null ? null : UUID.fromString(principal.getName());
        return ApiResponse.success(useCase.list(employerId, viewerId), "Company reviews loaded");
    }

    @PutMapping("/api/job-seeker/companies/{employerId}/reviews")
    public ApiResponse<CompanyReviewItem> save(
            Principal principal,
            @PathVariable UUID employerId,
            @Valid @RequestBody SaveCompanyReviewRequest request) {
        return ApiResponse.success(
                useCase.save(employerId, UUID.fromString(principal.getName()),
                        request.rating(), request.title(), request.pros(), request.cons()),
                "Company review saved");
    }

    @DeleteMapping("/api/job-seeker/companies/{employerId}/reviews")
    public ApiResponse<Void> delete(Principal principal, @PathVariable UUID employerId) {
        useCase.deleteOwn(employerId, UUID.fromString(principal.getName()));
        return ApiResponse.success(null, "Company review deleted");
    }
}
