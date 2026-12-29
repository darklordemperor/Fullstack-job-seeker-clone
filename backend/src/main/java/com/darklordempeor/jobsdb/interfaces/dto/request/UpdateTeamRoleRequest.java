package com.darklordempeor.jobsdb.interfaces.dto.request;

import com.darklordempeor.jobsdb.domain.model.EmployerTeamMember;
import jakarta.validation.constraints.NotNull;

public record UpdateTeamRoleRequest(@NotNull EmployerTeamMember.Role role) {
}
