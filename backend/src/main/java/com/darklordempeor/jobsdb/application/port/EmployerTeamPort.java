package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.domain.model.EmployerTeamMember;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface EmployerTeamPort {
    List<EmployerTeamMember> listMembers(UUID ownerEmployerId);

    List<EmployerTeamMember> listPendingInvitationsForEmail(String email);

    List<EmployerTeamMember> listActiveWorkspacesForUser(UUID memberUserId);

    Optional<EmployerTeamMember> findById(UUID memberId);

    Optional<EmployerTeamMember> findByOwnerAndEmail(UUID ownerEmployerId, String email);

    long countNonRevoked(UUID ownerEmployerId);

    EmployerTeamMember save(EmployerTeamMember member);

    EmployerTeamMember updateRole(UUID memberId, EmployerTeamMember.Role role);

    EmployerTeamMember updateStatus(UUID memberId, EmployerTeamMember.Status status, UUID memberUserId, Instant acceptedAt);

    boolean hasWorkspaceAccess(UUID actorUserId, UUID ownerEmployerId, Set<EmployerTeamMember.Role> allowedRoles);
}
