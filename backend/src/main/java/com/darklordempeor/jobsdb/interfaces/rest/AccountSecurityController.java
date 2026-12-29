package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.usecase.auth.AccountSecurityUseCase;
import com.darklordempeor.jobsdb.application.model.AccountModels.Status;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

@RestController
public class AccountSecurityController {
    private final AccountSecurityUseCase accounts;
    public AccountSecurityController(AccountSecurityUseCase accounts) { this.accounts=accounts; }
    public record TokenRequest(@NotBlank String token) {}
    public record EmailRequest(@NotBlank @Email @Size(max=320) String email) {}
    public record ResetRequest(@NotBlank String token,@NotBlank @Size(min=8,max=100) String password) {}
    public record ChangeRequest(@NotBlank String currentPassword,@NotBlank @Size(min=8,max=100) String password) {}
    public record Requested(boolean queued) {}
    @GetMapping("/api/account/security")
    public ApiResponse<Status> status(Principal principal) { return ApiResponse.success(accounts.status(UUID.fromString(principal.getName())),"Account loaded"); }
    @PostMapping("/api/account/verification")
    public ApiResponse<Requested> resend(Principal principal) { return ApiResponse.success(new Requested(accounts.requestVerification(UUID.fromString(principal.getName()))),"Verification request processed"); }
    @PostMapping("/api/auth/verify-email")
    @io.swagger.v3.oas.annotations.security.SecurityRequirements
    @io.swagger.v3.oas.annotations.Operation(summary="Consume a single-use email-verification token")
    public ApiResponse<Void> verify(@Valid @RequestBody TokenRequest request) { accounts.verify(request.token()); return ApiResponse.success(null,"Email verified"); }
    @PostMapping("/api/auth/password/request")
    @io.swagger.v3.oas.annotations.security.SecurityRequirements
    @io.swagger.v3.oas.annotations.Operation(summary="Request recovery",description="Always returns the same response, including unknown, banned and rate-limited accounts. Never returns a token.")
    public ApiResponse<Void> request(@Valid @RequestBody EmailRequest request) { accounts.requestReset(request.email()); return ApiResponse.success(null,"If this account is eligible, a recovery email will be sent"); }
    @PostMapping("/api/auth/password/reset")
    @io.swagger.v3.oas.annotations.security.SecurityRequirements
    @io.swagger.v3.oas.annotations.Operation(summary="Reset password and revoke all sessions",description="Requires an unused, unexpired recovery token. Password requires at least 8 characters and at most 72 UTF-8 bytes.")
    public ApiResponse<Void> reset(@Valid @RequestBody ResetRequest request) { accounts.reset(request.token(),request.password()); return ApiResponse.success(null,"Password reset. Sign in again"); }
    @PostMapping("/api/account/password")
    @io.swagger.v3.oas.annotations.Operation(summary="Change own password and revoke all sessions",description="Checks the current password. All existing access and refresh tokens are invalidated; sign in again.")
    public ApiResponse<Void> change(Principal principal,@Valid @RequestBody ChangeRequest request) { accounts.change(UUID.fromString(principal.getName()),request.currentPassword(),request.password()); return ApiResponse.success(null,"Password changed. Sign in again"); }
    @PostMapping("/api/account/sessions/revoke-all")
    @io.swagger.v3.oas.annotations.Operation(summary="Sign out all devices",description="Increments credential version and revokes all active access and refresh tokens for the authenticated user.")
    public ApiResponse<Void> revokeAllSessions(Principal principal) { accounts.revokeAllSessions(UUID.fromString(principal.getName())); return ApiResponse.success(null,"All sessions revoked. Sign in again"); }
}
