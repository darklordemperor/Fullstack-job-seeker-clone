package com.darklordempeor.jobsdb.application.usecase.employer;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.port.EmployerTeamPort;
import com.darklordempeor.jobsdb.domain.exception.ConflictException;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.exception.ForbiddenException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import com.darklordempeor.jobsdb.domain.model.EmployerTeamMember;
import com.darklordempeor.jobsdb.domain.model.User;
import com.darklordempeor.jobsdb.domain.model.UserRole;
import com.darklordempeor.jobsdb.domain.repository.UserRepository;
import com.darklordempeor.jobsdb.domain.service.EmployerTeamRules;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class EmployerTeamUseCaseTest {
    @Test
    void coversFullTeamLifecycleAndRules() {
        EmployerTeamPort teamPort = mock(EmployerTeamPort.class);
        UserRepository users = mock(UserRepository.class);
        EmployerTeamUseCase useCase = new EmployerTeamUseCase(teamPort, users);

        UUID ownerId = UUID.randomUUID();
        UUID recruiterId = UUID.randomUUID();
        UUID otherId = UUID.randomUUID();
        when(users.findById(ownerId)).thenReturn(Optional.of(new User(ownerId, "owner@acme.com", "hash", UserRole.ROLE_EMPLOYER, false, Instant.now())));
        when(users.findById(recruiterId)).thenReturn(Optional.of(new User(recruiterId, "recruiter@acme.com", "hash", UserRole.ROLE_EMPLOYER, false, Instant.now())));
        when(users.findById(otherId)).thenReturn(Optional.of(new User(otherId, "other@acme.com", "hash", UserRole.ROLE_EMPLOYER, false, Instant.now())));
        when(teamPort.findByOwnerAndEmail(ownerId, "recruiter@acme.com")).thenReturn(Optional.empty());
        when(teamPort.countNonRevoked(ownerId)).thenReturn(1L);
        when(teamPort.save(any())).thenAnswer(inv -> inv.getArgument(0));

        EmployerTeamMember invited = useCase.inviteMember(ownerId, "Recruiter@Acme.com", EmployerTeamMember.Role.RECRUITER);
        assertEquals("recruiter@acme.com", invited.invitedEmail());
        assertEquals(EmployerTeamMember.Status.INVITED, invited.status());

        // List members & pending invitations
        when(teamPort.listMembers(ownerId)).thenReturn(List.of(invited));
        assertEquals(1, useCase.listMembers(ownerId).size());
        when(teamPort.listPendingInvitationsForEmail("recruiter@acme.com")).thenReturn(List.of(invited));
        assertEquals(1, useCase.myPendingInvitations(recruiterId).size());
        assertThrows(ResourceNotFoundException.class, () -> useCase.myPendingInvitations(UUID.randomUUID()));

        // Re-inviting already non-revoked fails, re-inviting revoked succeeds
        when(teamPort.findByOwnerAndEmail(ownerId, "recruiter@acme.com")).thenReturn(Optional.of(invited));
        assertThrows(ConflictException.class, () -> useCase.inviteMember(ownerId, "recruiter@acme.com", EmployerTeamMember.Role.INTERVIEWER));
        EmployerTeamMember revokedRecord = new EmployerTeamMember(invited.id(), ownerId, null, invited.invitedEmail(),
                invited.role(), EmployerTeamMember.Status.REVOKED, invited.invitedAt(), null);
        when(teamPort.findByOwnerAndEmail(ownerId, "recruiter@acme.com")).thenReturn(Optional.of(revokedRecord));
        useCase.inviteMember(ownerId, "recruiter@acme.com", EmployerTeamMember.Role.INTERVIEWER);

        // Update role & revoke
        when(teamPort.findById(invited.id())).thenReturn(Optional.of(invited));
        when(teamPort.updateRole(invited.id(), EmployerTeamMember.Role.INTERVIEWER)).thenReturn(
                new EmployerTeamMember(invited.id(), ownerId, null, invited.invitedEmail(),
                        EmployerTeamMember.Role.INTERVIEWER, EmployerTeamMember.Status.INVITED, invited.invitedAt(), null));
        assertEquals(EmployerTeamMember.Role.INTERVIEWER, useCase.updateRole(ownerId, invited.id(), EmployerTeamMember.Role.INTERVIEWER).role());
        assertThrows(ResourceNotFoundException.class, () -> useCase.updateRole(UUID.randomUUID(), invited.id(), EmployerTeamMember.Role.INTERVIEWER));

        when(teamPort.findById(revokedRecord.id())).thenReturn(Optional.of(revokedRecord));
        assertThrows(ConflictException.class, () -> useCase.updateRole(ownerId, revokedRecord.id(), EmployerTeamMember.Role.RECRUITER));

        when(teamPort.findById(invited.id())).thenReturn(Optional.of(invited));
        when(teamPort.updateStatus(eq(invited.id()), eq(EmployerTeamMember.Status.REVOKED), any(), any())).thenReturn(revokedRecord);
        assertEquals(EmployerTeamMember.Status.REVOKED, useCase.revokeMember(ownerId, invited.id()).status());
        assertThrows(ResourceNotFoundException.class, () -> useCase.revokeMember(UUID.randomUUID(), invited.id()));

        // Accept invitation
        when(teamPort.updateStatus(eq(invited.id()), eq(EmployerTeamMember.Status.ACTIVE), eq(recruiterId), any()))
                .thenReturn(new EmployerTeamMember(invited.id(), ownerId, recruiterId, invited.invitedEmail(),
                        invited.role(), EmployerTeamMember.Status.ACTIVE, invited.invitedAt(), Instant.now()));
        EmployerTeamMember active = useCase.acceptInvitation(recruiterId, invited.id());
        assertEquals(EmployerTeamMember.Status.ACTIVE, active.status());
        assertThrows(ForbiddenException.class, () -> useCase.acceptInvitation(otherId, invited.id()));
        assertThrows(ResourceNotFoundException.class, () -> useCase.acceptInvitation(UUID.randomUUID(), invited.id()));
        assertThrows(ResourceNotFoundException.class, () -> useCase.acceptInvitation(recruiterId, UUID.randomUUID()));

        when(teamPort.findById(active.id())).thenReturn(Optional.of(active));
        assertThrows(ConflictException.class, () -> useCase.acceptInvitation(recruiterId, active.id()));

        // Owner/rule edge cases
        assertThrows(ResourceNotFoundException.class, () -> useCase.inviteMember(UUID.randomUUID(), "x@acme.com", EmployerTeamMember.Role.RECRUITER));
        assertThrows(ConflictException.class, () -> useCase.inviteMember(ownerId, "owner@acme.com", EmployerTeamMember.Role.INTERVIEWER));
        assertThrows(DomainException.class, () -> useCase.inviteMember(ownerId, "other@acme.com", EmployerTeamMember.Role.OWNER));
        assertThrows(DomainException.class, () -> EmployerTeamRules.requireAssignableRole(null));
        assertThrows(DomainException.class, () -> EmployerTeamRules.normalizeEmail(null));
        assertThrows(DomainException.class, () -> EmployerTeamRules.normalizeEmail("  "));
        assertThrows(DomainException.class, () -> EmployerTeamRules.normalizeEmail("not-an-email"));
        assertThrows(DomainException.class, () -> EmployerTeamRules.normalizeEmail("a".repeat(250) + "@b.com"));
        assertThrows(ConflictException.class, () -> EmployerTeamRules.requireSeatAvailable(EmployerTeamRules.MAX_TEAM_SEATS));
    }
}
