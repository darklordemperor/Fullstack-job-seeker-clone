package com.darklordempeor.jobsdb.application.model;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class CandidateDataExportModels {
    private CandidateDataExportModels() {}

    public record CandidateDataExport(
            UUID userId,
            Instant exportedAt,
            Map<String, Object> profile,
            Map<String, Object> links,
            List<Map<String, Object>> applications,
            List<Map<String, Object>> savedJobs) {}
}
