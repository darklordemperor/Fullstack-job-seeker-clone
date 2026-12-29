package com.darklordempeor.jobsdb.application.model;

import java.time.Instant;
import java.util.UUID;

public final class JobReportModels {
    private JobReportModels() {}

    public record JobReportView(
            UUID id,
            UUID jobId,
            String jobTitle,
            String jobStatus,
            UUID reporterId,
            String reporterEmail,
            String reason,
            String details,
            String status,
            String resolutionNote,
            Instant createdAt,
            Instant resolvedAt) {}
}
