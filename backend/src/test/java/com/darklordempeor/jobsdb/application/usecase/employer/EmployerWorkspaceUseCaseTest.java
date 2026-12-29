package com.darklordempeor.jobsdb.application.usecase.employer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anySet;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.JobView;
import com.darklordempeor.jobsdb.application.port.EmployerTeamPort;
import com.darklordempeor.jobsdb.domain.exception.ForbiddenException;
import com.darklordempeor.jobsdb.domain.model.EmployerTeamMember;
import com.darklordempeor.jobsdb.domain.model.Job;
import com.darklordempeor.jobsdb.domain.model.JobStatus;
import com.darklordempeor.jobsdb.domain.repository.JobRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class EmployerWorkspaceUseCaseTest {
    private final EmployerTeamPort team = mock(EmployerTeamPort.class);
    private final JobRepository jobs = mock(JobRepository.class);
    private final JobEnrichment enrichment = mock(JobEnrichment.class);
    private final EmployerWorkspaceUseCase useCase = new EmployerWorkspaceUseCase(team, jobs, enrichment);

    @Test
    void listsJoinedWorkspacesAndAuthorizedWorkspaceJobs() {
        UUID actor = UUID.randomUUID();
        UUID owner = UUID.randomUUID();
        EmployerTeamMember seat = new EmployerTeamMember(
                UUID.randomUUID(), owner, actor, "rec@acme.com",
                EmployerTeamMember.Role.RECRUITER, EmployerTeamMember.Status.ACTIVE, Instant.now(), Instant.now());
        when(team.listActiveWorkspacesForUser(actor)).thenReturn(List.of(seat));
        assertThat(useCase.listJoinedWorkspaces(actor)).containsExactly(seat);

        Job job = new Job(UUID.randomUUID(), owner, "Backend Dev", "Desc", "Bangkok", null, null, "THB", JobStatus.ACTIVE, Instant.now());
        JobView view = new JobView(job, "Acme", 2L);
        when(team.hasWorkspaceAccess(eq(actor), eq(owner), anySet())).thenReturn(true);
        when(jobs.findByEmployerId(owner)).thenReturn(List.of(job));
        when(enrichment.enrich(List.of(job))).thenReturn(List.of(view));
        assertThat(useCase.listWorkspaceJobs(actor, owner)).containsExactly(view);

        when(team.hasWorkspaceAccess(eq(actor), eq(owner), anySet())).thenReturn(false);
        assertThatThrownBy(() -> useCase.listWorkspaceJobs(actor, owner))
                .isInstanceOf(ForbiddenException.class);
    }
}
