package com.darklordempeor.jobsdb.application.usecase.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.JobReportModels.JobReportView;
import com.darklordempeor.jobsdb.application.port.AuditPort;
import com.darklordempeor.jobsdb.application.port.JobReportPort;
import com.darklordempeor.jobsdb.domain.exception.ConflictException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JobReportUseCaseTest {

    private final JobReportPort port = mock(JobReportPort.class);
    private final AuditPort audit = mock(AuditPort.class);
    private final JobReportUseCase useCase = new JobReportUseCase(port, audit);

    @Test
    void submitsReportAndTruncatesLongDetails() {
        UUID reporterId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();
        when(port.activeJobExists(jobId)).thenReturn(true);
        when(port.existsByJobAndReporter(jobId, reporterId)).thenReturn(false);
        JobReportView created = sampleView(UUID.randomUUID(), jobId, "OPEN");
        when(port.create(eq(jobId), eq(reporterId), eq("SCAM"), anyString())).thenReturn(created);

        JobReportView result = useCase.submitReport(reporterId, jobId, " scam ", "x".repeat(1200));

        assertThat(result).isEqualTo(created);
        verify(port).create(jobId, reporterId, "SCAM", "x".repeat(1000));
    }

    @Test
    void rejectsInvalidMissingOrDuplicateReports() {
        UUID reporterId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();

        assertThatThrownBy(() -> useCase.submitReport(reporterId, jobId, null, null))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> useCase.submitReport(reporterId, jobId, "UNKNOWN", ""))
                .isInstanceOf(IllegalArgumentException.class);

        when(port.activeJobExists(jobId)).thenReturn(false);
        assertThatThrownBy(() -> useCase.submitReport(reporterId, jobId, "SPAM", "   "))
                .isInstanceOf(ResourceNotFoundException.class);

        when(port.activeJobExists(jobId)).thenReturn(true);
        when(port.existsByJobAndReporter(jobId, reporterId)).thenReturn(true);
        assertThatThrownBy(() -> useCase.submitReport(reporterId, jobId, "SPAM", null))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void listsReportsWithDefaultAndExplicitStatus() {
        when(port.listByStatus("OPEN", 100)).thenReturn(List.of());
        when(port.listByStatus("ALL", 100)).thenReturn(List.of());

        assertThat(useCase.listReports(null)).isEmpty();
        assertThat(useCase.listReports(" ")).isEmpty();
        assertThat(useCase.listReports("all")).isEmpty();
        assertThatThrownBy(() -> useCase.listReports("BOGUS")).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void resolvesReportForCloseJobAndDismiss() {
        UUID adminId = UUID.randomUUID();
        UUID reportId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();
        JobReportView open = sampleView(reportId, jobId, "OPEN");
        JobReportView closed = sampleView(reportId, jobId, "RESOLVED_CLOSED");
        JobReportView dismissed = sampleView(reportId, jobId, "DISMISSED");

        when(port.findById(reportId)).thenReturn(Optional.of(open));
        when(port.resolve(eq(reportId), eq(adminId), eq("RESOLVED_CLOSED"), eq("confirmed"), eq(true))).thenReturn(closed);
        when(port.resolve(eq(reportId), eq(adminId), eq("DISMISSED"), eq(null), eq(false))).thenReturn(dismissed);

        assertThat(useCase.resolveReport(adminId, reportId, "CLOSE_JOB", " confirmed ")).isEqualTo(closed);
        assertThat(useCase.resolveReport(adminId, reportId, "dismiss", "")).isEqualTo(dismissed);
        verify(audit).audit(adminId, "RESOLVE_JOB_REPORT", "JOB_REPORT", reportId, "action=CLOSE_JOB, jobId=" + jobId);
    }

    @Test
    void rejectsInvalidResolutionStatesAndActions() {
        UUID adminId = UUID.randomUUID();
        UUID reportId = UUID.randomUUID();

        assertThatThrownBy(() -> useCase.resolveReport(adminId, reportId, null, null))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> useCase.resolveReport(adminId, reportId, "DELETE", null))
                .isInstanceOf(IllegalArgumentException.class);

        when(port.findById(reportId)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> useCase.resolveReport(adminId, reportId, "DISMISS", null))
                .isInstanceOf(ResourceNotFoundException.class);

        when(port.findById(reportId)).thenReturn(Optional.of(sampleView(reportId, UUID.randomUUID(), "DISMISSED")));
        assertThatThrownBy(() -> useCase.resolveReport(adminId, reportId, "CLOSE_JOB", null))
                .isInstanceOf(ConflictException.class);
    }

    private JobReportView sampleView(UUID id, UUID jobId, String status) {
        return new JobReportView(id, jobId, "Engineer", "ACTIVE", UUID.randomUUID(),
                "seeker@test.com", "SPAM", "dup", status, null, Instant.now(), null);
    }
}
