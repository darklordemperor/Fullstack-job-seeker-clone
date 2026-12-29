package com.darklordempeor.jobsdb.application.model;

import java.util.UUID;

public final class JobInsightsModels {
    private JobInsightsModels() {}

    public record SalaryInsights(
            String currency,
            long sampleSize,
            Integer marketMin,
            Integer marketAverage,
            Integer marketMax,
            String locationScope) {}

    public record SimilarJobSummary(
            UUID id,
            String title,
            String companyName,
            String location,
            String employmentType,
            String workMode,
            Integer salaryMin,
            Integer salaryMax,
            String salaryCurrency) {}
}
