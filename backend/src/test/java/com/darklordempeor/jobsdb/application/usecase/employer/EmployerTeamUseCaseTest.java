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
import com.darklordempeor.jobsdb.domain.model.EmployerTeamMember;
import com.darklordempeor.jobsdb.domain.model.User;
import com.darklordempeor.jobsdb.domain.model.UserRole;
import com.darklordempeor.jobsdb.domain.repository.UserRepository;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class EmployerTeamUseCaseTest {
    @Test
    void invitesAcceptsAndEnforcesTeamRoleBoundaries() {
        EmployerTeamPort teamPort = mock(EmployerTeamPort.class);
        UserRepository users = mock(UserRepository.class);
        EmployerTeamUseCase useCase = new EmployerTeamUseCase(teamPort, users);

        UUID ownerId = UUID.randomUUID();
        UUID recruiterId = UUID.randomUUID();
        when(users.findById(ownerId)).thenReturn(Optional.of(new User(ownerId, "owner@acme.com", "hash", UserRole.ROLE_EMPLOYER, false, Instant.now())));
        when(users.findById(recruiterId)).thenReturn(Optional.of(new User(recruiterId, "recruiter@acme.com", "hash", UserRole.ROLE_EMPLOYER, false, Instant.now())));
        when(teamPort.findByOwnerAndEmail(ownerId, "recruiter@acme.com")).thenReturn(Optional.empty());
        when(teamPort.countNonRevoked(ownerId)).thenReturn(1L);
        when(teamPort.save(any())).thenAnswer(inv -> inv.getArgument(0));

        EmployerTeamMember invited = useCase.inviteMember(ownerId, "Recruiter@Acme.com", EmployerTeamMember.Role.RECRUITER);
        assertEquals("recruiter@acme.com", invited.invitedEmail());
        assertEquals(EmployerTeamMember.Status.INVITED, invited.status());

        when(teamPort.findById(invited.id())).thenReturn(Optional.of(invited));
        when(teamPort.updateStatus(eq(invited.id()), eq(EmployerTeamMember.Status.ACTIVE), eq(recruiterId), any()))
                .thenReturn(new EmployerTeamMember(invited.id(), ownerId, recruiterId, invited.invitedEmail(),
                        invited.role(), EmployerTeamMember.Status.ACTIVE, invited.invitedAt(), Instant.now()));

        EmployerTeamMember active = useCase.acceptInvitation(recruiterId, invited.id());
        assertEquals(EmployerTeamMember.Status.ACTIVE, active.status());
        assertEquals(recruiterId, active.memberUserId());

        assertThrows(ConflictException.class, () -> useCase.inviteMember(ownerId, "owner@acme.com", EmployerTeamMember.Role.INTERVIEWER));
        assertThrows(DomainException.class, () -> useCase.inviteMember(ownerId, "other@acme.com", EmployerTeamMember.Role.OWNER));
    }
}
