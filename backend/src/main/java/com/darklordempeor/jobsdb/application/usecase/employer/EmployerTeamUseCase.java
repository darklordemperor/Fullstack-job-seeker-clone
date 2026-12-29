package com.darklordempeor.jobsdb.application.usecase.employer;

import com.darklordempeor.jobsdb.application.port.EmployerTeamPort;
import com.darklordempeor.jobsdb.domain.exception.ConflictException;
import com.darklordempeor.jobsdb.domain.exception.ForbiddenException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import com.darklordempeor.jobsdb.domain.model.EmployerTeamMember;
import com.darklordempeor.jobsdb.domain.model.User;
import com.darklordempeor.jobsdb.domain.repository.UserRepository;
import com.darklordempeor.jobsdb.domain.service.EmployerTeamRules;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class EmployerTeamUseCase {
    private final EmployerTeamPort team;
    private final UserRepository users;

    public EmployerTeamUseCase(EmployerTeamPort team, UserRepository users) {
        this.team = team;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public List<EmployerTeamMember> listMembers(UUID ownerEmployerId) {
        return team.listMembers(ownerEmployerId);
    }

    @Transactional(readOnly = true)
    public List<EmployerTeamMember> myPendingInvitations(UUID actorUserId) {
        User actor = users.findById(actorUserId).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return team.listPendingInvitationsForEmail(actor.email());
    }

    public EmployerTeamMember inviteMember(UUID ownerEmployerId, String invitedEmail, EmployerTeamMember.Role role) {
        String normalizedEmail = EmployerTeamRules.normalizeEmail(invitedEmail);
        EmployerTeamRules.requireAssignableRole(role);

        User owner = users.findById(ownerEmployerId).orElseThrow(() -> new ResourceNotFoundException("Employer account not found"));
        if (owner.email().equalsIgnoreCase(normalizedEmail)) {
            throw new ConflictException("You cannot invite yourself to your own company workspace");
        }

        team.findByOwnerAndEmail(ownerEmployerId, normalizedEmail).ifPresent(existing -> {
            if (existing.status() != EmployerTeamMember.Status.REVOKED) {
                throw new ConflictException("This email already belongs to or has a pending invite for your team");
            }
        });

        EmployerTeamRules.requireSeatAvailable(team.countNonRevoked(ownerEmployerId));
        return team.save(new EmployerTeamMember(
                UUID.randomUUID(),
                ownerEmployerId,
                null,
                normalizedEmail,
                role,
                EmployerTeamMember.Status.INVITED,
                Instant.now(),
                null));
    }

    public EmployerTeamMember updateRole(UUID ownerEmployerId, UUID memberId, EmployerTeamMember.Role role) {
        EmployerTeamRules.requireAssignableRole(role);
        EmployerTeamMember member = team.findById(memberId)
                .filter(m -> m.ownerEmployerId().equals(ownerEmployerId))
                .orElseThrow(() -> new ResourceNotFoundException("Team member not found"));
        if (member.status() == EmployerTeamMember.Status.REVOKED) {
            throw new ConflictException("Cannot change role of a revoked team member");
        }
        return team.updateRole(memberId, role);
    }

    public EmployerTeamMember revokeMember(UUID ownerEmployerId, UUID memberId) {
        EmployerTeamMember member = team.findById(memberId)
                .filter(m -> m.ownerEmployerId().equals(ownerEmployerId))
                .orElseThrow(() -> new ResourceNotFoundException("Team member not found"));
        return team.updateStatus(memberId, EmployerTeamMember.Status.REVOKED, member.memberUserId(), member.acceptedAt());
    }

    public EmployerTeamMember acceptInvitation(UUID actorUserId, UUID memberId) {
        User actor = users.findById(actorUserId).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        EmployerTeamMember member = team.findById(memberId)
                .orElseThrow(() -> new ResourceNotFoundException("Invitation not found"));
        if (!member.invitedEmail().equalsIgnoreCase(actor.email())) {
            throw new ForbiddenException("This invitation was issued to a different email address");
        }
        if (member.status() != EmployerTeamMember.Status.INVITED) {
            throw new ConflictException("Invitation is no longer pending");
        }
        return team.updateStatus(memberId, EmployerTeamMember.Status.ACTIVE, actorUserId, Instant.now());
    }
}
