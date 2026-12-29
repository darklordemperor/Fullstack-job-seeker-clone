package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.OfferCommand;
import com.darklordempeor.jobsdb.application.usecase.offer.OfferUseCase;
import com.darklordempeor.jobsdb.domain.model.JobOffer;
import com.darklordempeor.jobsdb.interfaces.dto.request.CreateOfferRequest;
import com.darklordempeor.jobsdb.interfaces.dto.request.OfferResponseRequest;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Job Offers", description = "Employer-issued job offers and candidate responses")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
public class OfferController {
    private final OfferUseCase offers;

    public OfferController(OfferUseCase offers) {
        this.offers = offers;
    }

    @PostMapping("/api/employer/applications/{applicationId}/offers")
    @Operation(summary = "Send a formal job offer to an applicant in REVIEWING status")
    public ApiResponse<JobOffer> create(
            Principal principal,
            @PathVariable UUID applicationId,
            @Valid @RequestBody CreateOfferRequest request) {
        JobOffer created = offers.createOffer(
                UUID.fromString(principal.getName()),
                applicationId,
                new OfferCommand(request.salaryAmount(), request.currency(), request.startDate(), request.expiresAt(), request.terms()));
        return ApiResponse.success(created, "Job offer created");
    }

    @GetMapping("/api/employer/applications/{applicationId}/offers")
    @Operation(summary = "List job offers for an owned application")
    public ApiResponse<List<JobOffer>> employerOffers(Principal principal, @PathVariable UUID applicationId) {
        return ApiResponse.success(offers.listForEmployer(UUID.fromString(principal.getName()), applicationId), "Job offers loaded");
    }

    @PostMapping("/api/employer/offers/{offerId}/withdraw")
    @Operation(summary = "Withdraw a pending job offer")
    public ApiResponse<JobOffer> withdraw(Principal principal, @PathVariable UUID offerId) {
        return ApiResponse.success(offers.withdrawOffer(UUID.fromString(principal.getName()), offerId), "Job offer withdrawn");
    }

    @GetMapping("/api/job-seeker/applications/{applicationId}/offers")
    @Operation(summary = "List job offers for the candidate's own application")
    public ApiResponse<List<JobOffer>> candidateOffers(Principal principal, @PathVariable UUID applicationId) {
        return ApiResponse.success(offers.listForCandidate(UUID.fromString(principal.getName()), applicationId), "Job offers loaded");
    }

    @PostMapping("/api/job-seeker/offers/{offerId}/respond")
    @Operation(summary = "Accept or decline a pending job offer")
    public ApiResponse<JobOffer> respond(
            Principal principal,
            @PathVariable UUID offerId,
            @Valid @RequestBody OfferResponseRequest request) {
        JobOffer updated = offers.respondToOffer(UUID.fromString(principal.getName()), offerId, request.accept(), request.note());
        return ApiResponse.success(updated, request.accept() ? "Job offer accepted" : "Job offer declined");
    }
}
