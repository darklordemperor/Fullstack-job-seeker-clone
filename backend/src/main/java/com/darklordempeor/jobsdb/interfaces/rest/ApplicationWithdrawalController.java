package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.usecase.jobseeker.WithdrawApplicationUseCase;
import com.darklordempeor.jobsdb.application.model.HiringModels.ApplicationView;
import com.darklordempeor.jobsdb.domain.model.ApplicationStatus;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.security.Principal;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

@RestController
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name="bearer-jwt")
public class ApplicationWithdrawalController {
    private final WithdrawApplicationUseCase withdrawal;
    public ApplicationWithdrawalController(WithdrawApplicationUseCase withdrawal) { this.withdrawal = withdrawal; }
    public record Request(@NotNull ApplicationStatus expectedStatus) {}

    @PostMapping("/api/applications/{id}/withdraw")
    @io.swagger.v3.oas.annotations.Operation(summary="Withdraw my application", description="Candidate owner only. SUBMITTED or REVIEWING; stale/terminal state returns 409. Preserves snapshots and timeline, cancels active interviews with revisions, and notifies the employer atomically. Reapplication remains disallowed.")
    public ApiResponse<ApplicationView> withdraw(Principal principal, @PathVariable UUID id, @Valid @RequestBody Request request) {
        return ApiResponse.success(withdrawal.withdraw(UUID.fromString(principal.getName()), id, request.expectedStatus()), "Application withdrawn");
    }
}
