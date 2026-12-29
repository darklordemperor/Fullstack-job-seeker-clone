package com.darklordempeor.jobsdb.domain.model;

import java.time.Instant;
import java.util.UUID;

public record EmployerTeamMember(
        UUID id,
        UUID ownerEmployerId,
        UUID memberUserId,
        String invitedEmail,
        Role role,
        Status status,
        Instant invitedAt,
        Instant acceptedAt) {

    public enum Role {
        OWNER,
        RECRUITER,
        INTERVIEWER;

        public boolean canManageTeam() {
            return this == OWNER;
        }

        public boolean canManageJobs() {
            return this == OWNER || this == RECRUITER;
        }

        public boolean canSubmitScorecard() {
            return this == OWNER || this == RECRUITER || this == INTERVIEWER;
        }
    }

    public enum Status {
        INVITED,
        ACTIVE,
        REVOKED
    }
}
