package com.darklordempeor.jobsdb.domain.service;

import com.darklordempeor.jobsdb.domain.exception.ConflictException;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.model.EmployerTeamMember;
import java.util.Locale;

public final class EmployerTeamRules {
    public static final int MAX_TEAM_SEATS = 25;

    private EmployerTeamRules() {}

    public static String normalizeEmail(String email) {
        if (email == null || email.isBlank() || !email.contains("@") || email.trim().length() > 255) {
            throw new DomainException("A valid team member email is required");
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }

    public static void requireAssignableRole(EmployerTeamMember.Role role) {
        if (role == null || role == EmployerTeamMember.Role.OWNER) {
            throw new DomainException("Invited team members must have RECRUITER or INTERVIEWER role");
        }
    }

    public static void requireSeatAvailable(long currentActiveOrInvitedCount) {
        if (currentActiveOrInvitedCount >= MAX_TEAM_SEATS) {
            throw new ConflictException("Company workspace has reached the maximum of " + MAX_TEAM_SEATS + " team seats");
        }
    }
}
