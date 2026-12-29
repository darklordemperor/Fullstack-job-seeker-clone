package com.darklordempeor.jobsdb.application.usecase.employer;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.BulkHiringModels;
import com.darklordempeor.jobsdb.application.model.HiringModels;
import com.darklordempeor.jobsdb.application.port.ApplicationWorkflowPort;
import com.darklordempeor.jobsdb.application.usecase.notification.NotificationPublisher;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import com.darklordempeor.jobsdb.domain.model.ApplicationStatus;
import com.darklordempeor.jobsdb.domain.model.Job;
import com.darklordempeor.jobsdb.domain.model.JobStatus;
import com.darklordempeor.jobsdb.domain.repository.JobRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class HiringBulkAndExportTest {
    @Test
    void bulkTransitionsValidItemsReportsConflictsAndEnforcesBatchLimits() {
        ApplicationWorkflowPort workflow = mock(ApplicationWorkflowPort.class);
        JobRepository jobs = mock(JobRepository.class);
        NotificationPublisher notifications = mock(NotificationPublisher.class);
        HiringUseCase useCase = new HiringUseCase(workflow, jobs, notifications);

        UUID employerId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();
        UUID otherJobId = UUID.randomUUID();
        UUID appOk = UUID.randomUUID();
        UUID appStale = UUID.randomUUID();
        UUID appWrongJob = UUID.randomUUID();
        UUID appMissing = UUID.randomUUID();
        UUID seekerId = UUID.randomUUID();
        Instant now = Instant.parse("2026-12-29T00:00:00Z");

        when(jobs.findById(jobId)).thenReturn(Optional.of(
                new Job(jobId, employerId, "Backend Engineer", "Desc", "Bangkok", 80000, 120000, "THB", JobStatus.ACTIVE, now)));

        HiringModels.ApplicationView viewOk = new HiringModels.ApplicationView(appOk, jobId, seekerId, ApplicationStatus.SUBMITTED, now, "Backend Engineer", "Acme", "Alice", "alice@example.com");
        HiringModels.ApplicationView viewOkUpdated = new HiringModels.ApplicationView(appOk, jobId, seekerId, ApplicationStatus.REVIEWING, now, "Backend Engineer", "Acme", "Alice", "alice@example.com");
        HiringModels.ApplicationView viewStale = new HiringModels.ApplicationView(appStale, jobId, seekerId, ApplicationStatus.REJECTED, now, "Backend Engineer", "Acme", "Bob", "bob@example.com");
        HiringModels.ApplicationView viewWrongJob = new HiringModels.ApplicationView(appWrongJob, otherJobId, seekerId, ApplicationStatus.SUBMITTED, now, "Other", "Acme", "Carl", "carl@example.com");

        when(workflow.detail(appOk, true)).thenReturn(new HiringModels.Detail(viewOk, null, List.of()));
        when(workflow.detail(appStale, true)).thenReturn(new HiringModels.Detail(viewStale, null, List.of()));
        when(workflow.detail(appWrongJob, true)).thenReturn(new HiringModels.Detail(viewWrongJob, null, List.of()));
        when(workflow.detail(appMissing, true)).thenThrow(new ResourceNotFoundException("Missing"));
        when(workflow.transition(appOk, employerId, ApplicationStatus.SUBMITTED, ApplicationStatus.REVIEWING, "Shortlisted"))
                .thenReturn(viewOkUpdated);

        var result = useCase.bulkTransition(employerId, jobId, new BulkHiringModels.BulkTransitionCommand(
                List.of(
                        new BulkHiringModels.BulkItem(appOk, ApplicationStatus.SUBMITTED),
                        new BulkHiringModels.BulkItem(appStale, ApplicationStatus.SUBMITTED),
                        new BulkHiringModels.BulkItem(appWrongJob, ApplicationStatus.SUBMITTED),
                        new BulkHiringModels.BulkItem(appMissing, ApplicationStatus.SUBMITTED)),
                ApplicationStatus.REVIEWING,
                "Shortlisted"));

        assertEquals(1, result.updated().size());
        assertEquals(3, result.failed().size());
        verify(notifications).statusChanged(viewOkUpdated);

        assertThrows(DomainException.class, () -> useCase.bulkTransition(employerId, jobId,
                new BulkHiringModels.BulkTransitionCommand(null, ApplicationStatus.REVIEWING, "Reason")));
        assertThrows(DomainException.class, () -> useCase.bulkTransition(employerId, jobId,
                new BulkHiringModels.BulkTransitionCommand(List.of(), ApplicationStatus.REVIEWING, "Reason")));

        List<BulkHiringModels.BulkItem> overLimit = new ArrayList<>();
        for (int i = 0; i < 51; i++) {
            overLimit.add(new BulkHiringModels.BulkItem(UUID.randomUUID(), ApplicationStatus.SUBMITTED));
        }
        assertThrows(DomainException.class, () -> useCase.bulkTransition(employerId, jobId,
                new BulkHiringModels.BulkTransitionCommand(overLimit, ApplicationStatus.REVIEWING, "Reason")));
    }

    @Test
    void exportsCsvWithMultiPageAndFormulaInjectionProtection() {
        ApplicationWorkflowPort workflow = mock(ApplicationWorkflowPort.class);
        JobRepository jobs = mock(JobRepository.class);
        NotificationPublisher notifications = mock(NotificationPublisher.class);
        HiringUseCase useCase = new HiringUseCase(workflow, jobs, notifications);

        UUID employerId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();
        UUID appId = UUID.randomUUID();
        Instant now = Instant.parse("2026-12-29T00:00:00Z");

        when(jobs.findById(jobId)).thenReturn(Optional.of(
                new Job(jobId, employerId, "Engineer, Lead", "Desc", "Bangkok", 80000, 120000, "THB", JobStatus.ACTIVE, now)));
        HiringModels.ApplicationView row1 = new HiringModels.ApplicationView(
                appId, jobId, UUID.randomUUID(), ApplicationStatus.REVIEWING, now, "Engineer, Lead", "Acme", "=HYPERLINK(\"evil\")", "a@b.com");
        HiringModels.ApplicationView row2 = new HiringModels.ApplicationView(
                null, jobId, UUID.randomUUID(), null, null, "Line\nBreak", "Acme", "+123", "@user");
        when(workflow.applicants(jobId, null, 0, 50)).thenReturn(new HiringModels.Page<>(List.of(row1), 2, 2, 0));
        when(workflow.applicants(jobId, null, 1, 50)).thenReturn(new HiringModels.Page<>(List.of(row2), 2, 2, 1));

        String csv = useCase.exportApplicantsCsv(employerId, jobId, null);
        assertTrue(csv.startsWith("applicationId,applicantName,applicantEmail,status,appliedAt,jobTitle\r\n"));
        assertTrue(csv.contains("\"'=HYPERLINK(\"\"evil\"\")\""));
        assertTrue(csv.contains("\"Engineer, Lead\""));
        assertTrue(csv.contains("'+123"));
        assertTrue(csv.contains("'@user"));
        assertEquals("'-cmd", HiringUseCase.csvCell("-cmd"));
        assertEquals("", HiringUseCase.csvCell(null));
        assertEquals("\"a\rb\"", HiringUseCase.csvCell("a\rb"));
    }

    @Test
    void allowsActiveWorkspaceTeammateToAccessJobApplicants() {
        ApplicationWorkflowPort workflow = mock(ApplicationWorkflowPort.class);
        JobRepository jobs = mock(JobRepository.class);
        NotificationPublisher notifications = mock(NotificationPublisher.class);
        var teamPort = mock(com.darklordempeor.jobsdb.application.port.EmployerTeamPort.class);
        HiringUseCase useCase = new HiringUseCase(workflow, jobs, notifications, teamPort);

        UUID ownerId = UUID.randomUUID();
        UUID recruiterId = UUID.randomUUID();
        UUID strangerId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();
        when(jobs.findById(jobId)).thenReturn(Optional.of(
                new Job(jobId, ownerId, "Dev", "Desc", "Bangkok", 50000, 70000, "THB", JobStatus.ACTIVE, Instant.now())));
        when(teamPort.hasWorkspaceAccess(org.mockito.ArgumentMatchers.eq(recruiterId), org.mockito.ArgumentMatchers.eq(ownerId), org.mockito.ArgumentMatchers.anySet())).thenReturn(true);
        when(teamPort.hasWorkspaceAccess(org.mockito.ArgumentMatchers.eq(strangerId), org.mockito.ArgumentMatchers.eq(ownerId), org.mockito.ArgumentMatchers.anySet())).thenReturn(false);
        when(workflow.applicants(jobId, null, 0, 8)).thenReturn(HiringModels.Page.of(List.of(), 0, 0, 8));

        assertEquals(0, useCase.applicants(recruiterId, jobId, null, 0, 8).totalElements());
        assertThrows(com.darklordempeor.jobsdb.domain.exception.ForbiddenException.class,
                () -> useCase.applicants(strangerId, jobId, null, 0, 8));
    }
}
