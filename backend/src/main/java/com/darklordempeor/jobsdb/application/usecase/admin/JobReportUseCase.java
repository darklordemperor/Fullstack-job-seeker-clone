package com.darklordempeor.jobsdb.application.usecase.admin;

import com.darklordempeor.jobsdb.application.model.JobReportModels.JobReportView;
import com.darklordempeor.jobsdb.application.port.AuditPort;
import com.darklordempeor.jobsdb.application.port.JobReportPort;
import com.darklordempeor.jobsdb.domain.exception.ConflictException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class JobReportUseCase {
    private static final Set<String> ALLOWED_REASONS = Set.of("SPAM", "SCAM", "INACCURATE", "OFFENSIVE", "OTHER");
    private static final Set<String> ALLOWED_STATUSES = Set.of("OPEN", "RESOLVED_CLOSED", "DISMISSED", "ALL");

    private final JobReportPort reports;
    private final AuditPort audit;

    public JobReportUseCase(JobReportPort reports, AuditPort audit) {
        this.reports = reports;
        this.audit = audit;
    }

    @Transactional
    public JobReportView submitReport(UUID reporterId, UUID jobId, String rawReason, String rawDetails) {
        String reason = normalizeReason(rawReason);
        String details = normalizeNote(rawDetails, 1000);
        if (!reports.activeJobExists(jobId)) {
            throw new ResourceNotFoundException("Job not found");
        }
        if (reports.existsByJobAndReporter(jobId, reporterId)) {
            throw new ConflictException("You have already reported this job");
        }
        return reports.create(jobId, reporterId, reason, details);
    }

    @Transactional(readOnly = true)
    public List<JobReportView> listReports(String rawStatus) {
        String status = (rawStatus == null || rawStatus.isBlank())
                ? "OPEN"
                : rawStatus.trim().toUpperCase(Locale.ROOT);
        if (!ALLOWED_STATUSES.contains(status)) {
            throw new IllegalArgumentException("Invalid report status filter");
        }
        return reports.listByStatus(status, 100);
    }

    @Transactional
    public JobReportView resolveReport(UUID adminId, UUID reportId, String rawAction, String rawNote) {
        String action = rawAction == null ? "" : rawAction.trim().toUpperCase(Locale.ROOT);
        boolean closeJob;
        String targetStatus;
        if ("CLOSE_JOB".equals(action)) {
            closeJob = true;
            targetStatus = "RESOLVED_CLOSED";
        } else if ("DISMISS".equals(action)) {
            closeJob = false;
            targetStatus = "DISMISSED";
        } else {
            throw new IllegalArgumentException("Invalid resolution action");
        }

        JobReportView existing = reports.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found"));
        if (!"OPEN".equals(existing.status())) {
            throw new ConflictException("Report is already resolved");
        }
        String note = normalizeNote(rawNote, 500);
        JobReportView resolved = reports.resolve(reportId, adminId, targetStatus, note, closeJob);
        audit.audit(adminId, "RESOLVE_JOB_REPORT", "JOB_REPORT", reportId,
                "action=" + action + ", jobId=" + existing.jobId());
        return resolved;
    }

    private String normalizeReason(String rawReason) {
        String normalized = rawReason == null ? "" : rawReason.trim().toUpperCase(Locale.ROOT);
        if (!ALLOWED_REASONS.contains(normalized)) {
            throw new IllegalArgumentException("Invalid report reason");
        }
        return normalized;
    }

    private String normalizeNote(String raw, int maxLen) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String trimmed = raw.trim();
        return trimmed.length() > maxLen ? trimmed.substring(0, maxLen) : trimmed;
    }
}
