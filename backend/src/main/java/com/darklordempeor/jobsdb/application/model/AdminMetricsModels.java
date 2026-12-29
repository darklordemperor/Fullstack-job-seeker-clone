package com.darklordempeor.jobsdb.application.model;

public final class AdminMetricsModels {
    private AdminMetricsModels() {}

    public record PlatformOverview(
            long activeJobs,
            long closedJobs,
            long overdueActiveJobs,
            long pendingEmails,
            long failedEmails,
            long applicationsLast7Days,
            long auditEventsLast7Days) {}
}
