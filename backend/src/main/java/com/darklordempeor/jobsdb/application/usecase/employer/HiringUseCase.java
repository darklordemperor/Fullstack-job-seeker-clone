package com.darklordempeor.jobsdb.application.usecase.employer;

import com.darklordempeor.jobsdb.application.model.BulkHiringModels;
import com.darklordempeor.jobsdb.application.model.HiringModels.*;
import com.darklordempeor.jobsdb.application.port.ApplicationWorkflowPort;
import com.darklordempeor.jobsdb.application.port.EmployerTeamPort;
import com.darklordempeor.jobsdb.domain.exception.*;
import com.darklordempeor.jobsdb.domain.model.ApplicationStatus;
import com.darklordempeor.jobsdb.domain.model.EmployerTeamMember;
import com.darklordempeor.jobsdb.domain.repository.JobRepository;
import com.darklordempeor.jobsdb.domain.service.ApplicationTransitions;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional
public class HiringUseCase {
    private static final Set<EmployerTeamMember.Role> HIRING_ROLES =
            EnumSet.of(EmployerTeamMember.Role.OWNER, EmployerTeamMember.Role.RECRUITER, EmployerTeamMember.Role.INTERVIEWER);

    private final ApplicationWorkflowPort hiring;
    private final JobRepository jobs;
    private final com.darklordempeor.jobsdb.application.usecase.notification.NotificationPublisher notifications;
    private final EmployerTeamPort team;

    public HiringUseCase(ApplicationWorkflowPort hiring, JobRepository jobs, com.darklordempeor.jobsdb.application.usecase.notification.NotificationPublisher notifications) {
        this(hiring, jobs, notifications, null);
    }

    @Autowired
    public HiringUseCase(ApplicationWorkflowPort hiring, JobRepository jobs,
            com.darklordempeor.jobsdb.application.usecase.notification.NotificationPublisher notifications,
            EmployerTeamPort team) {
        this.hiring = hiring;
        this.jobs = jobs;
        this.notifications = notifications;
        this.team = team;
    }
    public EmployerStats stats(UUID employer) { return hiring.stats(employer); }
    public Page<ApplicationView> applicants(UUID employer, UUID jobId, ApplicationStatus status, int page, int size) {
        ownedJob(employer, jobId);
        return hiring.applicants(jobId, status, Math.max(0, page), size(size));
    }
    public Detail employerDetail(UUID employer, UUID id) {
        Detail detail = hiring.detail(id, true);
        ownedJob(employer, detail.application().jobId());
        return detail;
    }
    public Detail seekerDetail(UUID seeker, UUID id) {
        Detail detail = hiring.detail(id, false);
        if (!detail.application().jobSeekerId().equals(seeker)) throw new ForbiddenException("This application belongs to another job seeker");
        return detail;
    }
    public ApplicationView transition(UUID employer, UUID id, ApplicationStatus expected, ApplicationStatus next, String note) {
        Detail detail = employerDetail(employer, id);
        if (detail.application().status() != expected) throw new ConflictException("Application changed; reload before updating");
        ApplicationTransitions.requireAllowed(expected, next);
        var updated = hiring.transition(id, employer, expected, next, note);
        notifications.statusChanged(updated);
        return updated;
    }

    public BulkHiringModels.BulkTransitionResult bulkTransition(
            UUID employer, UUID jobId, BulkHiringModels.BulkTransitionCommand command) {
        ownedJob(employer, jobId);
        if (command.items() == null || command.items().isEmpty()) {
            throw new DomainException("At least one applicant must be selected");
        }
        if (command.items().size() > 50) {
            throw new DomainException("Bulk transitions support at most 50 applicants per request");
        }
        List<ApplicationView> updated = new ArrayList<>();
        List<BulkHiringModels.BulkFailure> failed = new ArrayList<>();
        for (BulkHiringModels.BulkItem item : command.items()) {
            try {
                Detail detail = hiring.detail(item.applicationId(), true);
                if (!detail.application().jobId().equals(jobId)) {
                    failed.add(new BulkHiringModels.BulkFailure(item.applicationId(), "Application does not belong to this job"));
                    continue;
                }
                if (detail.application().status() != item.expectedStatus()) {
                    failed.add(new BulkHiringModels.BulkFailure(item.applicationId(), "Application changed; reload before updating"));
                    continue;
                }
                ApplicationTransitions.requireAllowed(item.expectedStatus(), command.status());
                ApplicationView moved = hiring.transition(item.applicationId(), employer, item.expectedStatus(), command.status(), command.reason());
                notifications.statusChanged(moved);
                updated.add(moved);
            } catch (DomainException ex) {
                failed.add(new BulkHiringModels.BulkFailure(item.applicationId(), ex.getMessage()));
            }
        }
        return new BulkHiringModels.BulkTransitionResult(updated, failed);
    }

    @Transactional(readOnly = true)
    public String exportApplicantsCsv(UUID employer, UUID jobId, ApplicationStatus status) {
        ownedJob(employer, jobId);
        StringBuilder csv = new StringBuilder();
        csv.append("applicationId,applicantName,applicantEmail,status,appliedAt,jobTitle\r\n");
        int page = 0;
        int maxPages = 20;
        while (page < maxPages) {
            Page<ApplicationView> batch = hiring.applicants(jobId, status, page, 50);
            for (ApplicationView row : batch.content()) {
                csv.append(csvCell(row.id() == null ? "" : row.id().toString())).append(',')
                        .append(csvCell(row.applicantName())).append(',')
                        .append(csvCell(row.applicantEmail())).append(',')
                        .append(csvCell(row.status() == null ? "" : row.status().name())).append(',')
                        .append(csvCell(row.appliedAt() == null ? "" : row.appliedAt().toString())).append(',')
                        .append(csvCell(row.jobTitle())).append("\r\n");
            }
            if (batch.content().isEmpty() || page + 1 >= batch.totalPages()) {
                break;
            }
            page++;
        }
        return csv.toString();
    }

    static String csvCell(String raw) {
        String value = raw == null ? "" : raw;
        if (!value.isEmpty()) {
            char first = value.charAt(0);
            if (first == '=' || first == '+' || first == '-' || first == '@') {
                value = "'" + value;
            }
        }
        boolean needsQuotes = value.contains(",") || value.contains("\"") || value.contains("\n") || value.contains("\r");
        if (!needsQuotes) {
            return value;
        }
        return "\"" + value.replace("\"", "\"\"") + "\"";
    }
    public Page<ApplicationView> mine(UUID user, int page, int size) { return hiring.mine(user, Math.max(0, page), size(size)); }
    public List<ApplicationView> mine(UUID user) { return hiring.mine(user); }
    private void ownedJob(UUID user, UUID jobId) {
        var job = jobs.findById(jobId).orElseThrow(() -> new ResourceNotFoundException("Job not found"));
        boolean allowed = job.employerId().equals(user)
                || (team != null && team.hasWorkspaceAccess(user, job.employerId(), HIRING_ROLES));
        if (!allowed) throw new ForbiddenException("Employers can only access applicants for their own jobs");
    }
    private int size(int size) { return Math.max(1, Math.min(50, size)); }
}
