package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.usecase.employer.EmployerTeamUseCase;
import com.darklordempeor.jobsdb.domain.model.EmployerTeamMember;
import com.darklordempeor.jobsdb.interfaces.dto.request.InviteTeamMemberRequest;
import com.darklordempeor.jobsdb.interfaces.dto.request.UpdateTeamRoleRequest;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/employer/team")
@Tag(name = "Employer Team", description = "Company workspace seats, invitations and hiring roles")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
public class EmployerTeamController {
    private final EmployerTeamUseCase team;

    public EmployerTeamController(EmployerTeamUseCase team) {
        this.team = team;
    }

    @GetMapping
    @Operation(summary = "List company workspace team members and pending invitations")
    public ApiResponse<List<EmployerTeamMember>> list(Principal principal) {
        return ApiResponse.success(team.listMembers(UUID.fromString(principal.getName())), "Team members loaded");
    }

    @GetMapping("/my-invitations")
    @Operation(summary = "List pending workspace invitations addressed to the authenticated employer")
    public ApiResponse<List<EmployerTeamMember>> myInvitations(Principal principal) {
        return ApiResponse.success(team.myPendingInvitations(UUID.fromString(principal.getName())), "Invitations loaded");
    }

    @PostMapping("/invitations")
    @Operation(summary = "Invite a recruiter or interviewer to the company workspace")
    public ApiResponse<EmployerTeamMember> invite(Principal principal, @Valid @RequestBody InviteTeamMemberRequest request) {
        return ApiResponse.success(
                team.inviteMember(UUID.fromString(principal.getName()), request.email(), request.role()),
                "Team invitation created");
    }

    @PatchMapping("/{memberId}/role")
    @Operation(summary = "Update a team member's hiring role")
    public ApiResponse<EmployerTeamMember> updateRole(
            Principal principal,
            @PathVariable UUID memberId,
            @Valid @RequestBody UpdateTeamRoleRequest request) {
        return ApiResponse.success(
                team.updateRole(UUID.fromString(principal.getName()), memberId, request.role()),
                "Team role updated");
    }

    @DeleteMapping("/{memberId}")
    @Operation(summary = "Revoke a team member or pending invitation")
    public ApiResponse<EmployerTeamMember> revoke(Principal principal, @PathVariable UUID memberId) {
        return ApiResponse.success(team.revokeMember(UUID.fromString(principal.getName()), memberId), "Team member revoked");
    }

    @PostMapping("/{memberId}/accept")
    @Operation(summary = "Accept a pending workspace invitation issued to the authenticated employer email")
    public ApiResponse<EmployerTeamMember> accept(Principal principal, @PathVariable UUID memberId) {
        return ApiResponse.success(team.acceptInvitation(UUID.fromString(principal.getName()), memberId), "Invitation accepted");
    }
}
