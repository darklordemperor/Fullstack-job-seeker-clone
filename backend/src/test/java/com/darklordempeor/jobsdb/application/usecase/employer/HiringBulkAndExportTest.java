package com.darklordempeor.jobsdb.application.usecase.employer;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.BulkHiringModels;
import com.darklordempeor.jobsdb.application.model.HiringModels;
import com.darklordempeor.jobsdb.application.port.ApplicationWorkflowPort;
import com.darklordempeor.jobsdb.application.usecase.notification.NotificationPublisher;
import com.darklordempeor.jobsdb.domain.model.ApplicationStatus;
import com.darklordempeor.jobsdb.domain.model.Job;
import com.darklordempeor.jobsdb.domain.model.JobStatus;
import com.darklordempeor.jobsdb.domain.repository.JobRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class HiringBulkAndExportTest {
    @Test
    void bulkTransitionsValidItemsAndReportsStaleConflicts() {
        ApplicationWorkflowPort workflow = mock(ApplicationWorkflowPort.class);
        JobRepository jobs = mock(JobRepository.class);
        NotificationPublisher notifications = mock(NotificationPublisher.class);
        HiringUseCase useCase = new HiringUseCase(workflow, jobs, notifications);

        UUID employerId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();
        UUID appOk = UUID.randomUUID();
        UUID appStale = UUID.randomUUID();
        UUID seekerId = UUID.randomUUID();
        Instant now = Instant.parse("2026-12-29T00:00:00Z");

        when(jobs.findById(jobId)).thenReturn(Optional.of(
                new Job(jobId, employerId, "Backend Engineer", "Desc", "Bangkok", 80000, 120000, "THB", JobStatus.ACTIVE, now)));

        HiringModels.ApplicationView viewOk = new HiringModels.ApplicationView(appOk, jobId, seekerId, ApplicationStatus.SUBMITTED, now, "Backend Engineer", "Acme", "Alice", "alice@example.com");
        HiringModels.ApplicationView viewOkUpdated = new HiringModels.ApplicationView(appOk, jobId, seekerId, ApplicationStatus.REVIEWING, now, "Backend Engineer", "Acme", "Alice", "alice@example.com");
        HiringModels.ApplicationView viewStale = new HiringModels.ApplicationView(appStale, jobId, seekerId, ApplicationStatus.REJECTED, now, "Backend Engineer", "Acme", "Bob", "bob@example.com");

        when(workflow.detail(appOk, true)).thenReturn(new HiringModels.Detail(viewOk, null, List.of()));
        when(workflow.detail(appStale, true)).thenReturn(new HiringModels.Detail(viewStale, null, List.of()));
        when(workflow.transition(appOk, employerId, ApplicationStatus.SUBMITTED, ApplicationStatus.REVIEWING, "Shortlisted"))
                .thenReturn(viewOkUpdated);

        var result = useCase.bulkTransition(employerId, jobId, new BulkHiringModels.BulkTransitionCommand(
                List.of(
                        new BulkHiringModels.BulkItem(appOk, ApplicationStatus.SUBMITTED),
                        new BulkHiringModels.BulkItem(appStale, ApplicationStatus.SUBMITTED)),
                ApplicationStatus.REVIEWING,
                "Shortlisted"));

        assertEquals(1, result.updated().size());
        assertEquals(1, result.failed().size());
        assertEquals(appStale, result.failed().get(0).applicationId());
        verify(notifications).statusChanged(viewOkUpdated);
    }

    @Test
    void exportsCsvWithFormulaInjectionProtection() {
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
        HiringModels.ApplicationView row = new HiringModels.ApplicationView(
                appId, jobId, UUID.randomUUID(), ApplicationStatus.REVIEWING, now, "Engineer, Lead", "Acme", "=HYPERLINK(\"evil\")", "a@b.com");
        when(workflow.applicants(jobId, null, 0, 50)).thenReturn(HiringModels.Page.of(List.of(row), 1, 0, 50));

        String csv = useCase.exportApplicantsCsv(employerId, jobId, null);
        assertTrue(csv.startsWith("applicationId,applicantName,applicantEmail,status,appliedAt,jobTitle\r\n"));
        assertTrue(csv.contains("\"'=HYPERLINK(\"\"evil\"\")\""));
        assertTrue(csv.contains("\"Engineer, Lead\""));
    }
}
