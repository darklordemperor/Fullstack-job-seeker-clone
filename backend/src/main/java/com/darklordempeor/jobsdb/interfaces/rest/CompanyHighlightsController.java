package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.CompanyHighlightsModels.CompanyHighlightsView;
import com.darklordempeor.jobsdb.application.model.CompanyHighlightsModels.UpdateCompanyHighlightsCommand;
import com.darklordempeor.jobsdb.application.usecase.employer.CompanyHighlightsUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.security.Principal;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Company Highlights", description = "Public and employer-managed company industry, size, and benefits")
public class CompanyHighlightsController {
    private final CompanyHighlightsUseCase useCase;

    public CompanyHighlightsController(CompanyHighlightsUseCase useCase) {
        this.useCase = useCase;
    }

    public record CompanyHighlightsRequest(
            @Size(max = 120) String industry,
            @Size(max = 60) String companySize,
            Integer foundedYear,
            List<String> benefits) {}

    @GetMapping("/api/companies/{employerId}/highlights")
    @io.swagger.v3.oas.annotations.security.SecurityRequirements
    @Operation(summary = "Get public company highlights and benefits")
    public ApiResponse<CompanyHighlightsView> publicHighlights(@PathVariable UUID employerId) {
        return ApiResponse.success(useCase.get(employerId), "Company highlights loaded");
    }

    @GetMapping("/api/employer/company/highlights")
    @io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
    @Operation(summary = "Get own company highlights and benefits")
    public ApiResponse<CompanyHighlightsView> ownHighlights(Principal principal) {
        return ApiResponse.success(useCase.get(UUID.fromString(principal.getName())), "Company highlights loaded");
    }

    @PutMapping("/api/employer/company/highlights")
    @io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
    @Operation(summary = "Update own company highlights and benefits")
    public ApiResponse<CompanyHighlightsView> updateHighlights(Principal principal, @Valid @RequestBody CompanyHighlightsRequest req) {
        return ApiResponse.success(
                useCase.update(UUID.fromString(principal.getName()),
                        new UpdateCompanyHighlightsCommand(req.industry(), req.companySize(), req.foundedYear(), req.benefits())),
                "Company highlights saved");
    }
}
