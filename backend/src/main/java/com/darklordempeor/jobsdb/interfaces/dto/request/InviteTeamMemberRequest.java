package com.darklordempeor.jobsdb.interfaces.dto.request;

import com.darklordempeor.jobsdb.domain.model.EmployerTeamMember;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record InviteTeamMemberRequest(
        @NotBlank @Email String email,
        @NotNull EmployerTeamMember.Role role) {
}
