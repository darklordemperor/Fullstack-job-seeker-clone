package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.usecase.employer.EmployerWorkspaceUseCase;
import com.darklordempeor.jobsdb.domain.model.EmployerTeamMember;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import com.darklordempeor.jobsdb.interfaces.dto.response.JobResponse;
import com.darklordempeor.jobsdb.interfaces.mapper.JobResponseAssembler;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.security.Principal;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/employer/team/workspaces")
@Tag(name = "Employer Team", description = "Shared company workspaces accessible to accepted team members")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
public class EmployerWorkspaceController {
    private final EmployerWorkspaceUseCase workspaces;
    private final JobResponseAssembler assembler;

    public EmployerWorkspaceController(EmployerWorkspaceUseCase workspaces, JobResponseAssembler assembler) {
        this.workspaces = workspaces;
        this.assembler = assembler;
    }

    @GetMapping
    @Operation(summary = "List active company workspaces the authenticated employer belongs to")
    public ApiResponse<List<EmployerTeamMember>> listWorkspaces(Principal principal) {
        return ApiResponse.success(
                workspaces.listJoinedWorkspaces(UUID.fromString(principal.getName())),
                "Joined workspaces loaded");
    }

    @GetMapping("/{ownerEmployerId}/jobs")
    @Operation(summary = "List jobs in a shared company workspace where the caller holds an active team seat")
    public ApiResponse<List<JobResponse>> listWorkspaceJobs(Principal principal, @PathVariable UUID ownerEmployerId) {
        return ApiResponse.success(
                assembler.toResponses(workspaces.listWorkspaceJobs(UUID.fromString(principal.getName()), ownerEmployerId)),
                "Workspace jobs loaded");
    }
}
