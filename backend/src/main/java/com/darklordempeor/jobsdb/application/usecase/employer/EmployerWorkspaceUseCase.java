package com.darklordempeor.jobsdb.application.usecase.employer;

import com.darklordempeor.jobsdb.application.model.JobView;
import com.darklordempeor.jobsdb.application.port.EmployerTeamPort;
import com.darklordempeor.jobsdb.domain.exception.ForbiddenException;
import com.darklordempeor.jobsdb.domain.model.EmployerTeamMember;
import com.darklordempeor.jobsdb.domain.repository.JobRepository;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class EmployerWorkspaceUseCase {
    private static final Set<EmployerTeamMember.Role> READ_ROLES = Set.of(
            EmployerTeamMember.Role.OWNER,
            EmployerTeamMember.Role.RECRUITER,
            EmployerTeamMember.Role.INTERVIEWER);

    private final EmployerTeamPort team;
    private final JobRepository jobs;
    private final JobEnrichment enrichment;

    public EmployerWorkspaceUseCase(EmployerTeamPort team, JobRepository jobs, JobEnrichment enrichment) {
        this.team = team;
        this.jobs = jobs;
        this.enrichment = enrichment;
    }

    public List<EmployerTeamMember> listJoinedWorkspaces(UUID actorUserId) {
        return team.listActiveWorkspacesForUser(actorUserId);
    }

    public List<JobView> listWorkspaceJobs(UUID actorUserId, UUID ownerEmployerId) {
        if (!team.hasWorkspaceAccess(actorUserId, ownerEmployerId, READ_ROLES)) {
            throw new ForbiddenException("You do not have access to this company workspace");
        }
        return enrichment.enrich(jobs.findByEmployerId(ownerEmployerId));
    }
}
