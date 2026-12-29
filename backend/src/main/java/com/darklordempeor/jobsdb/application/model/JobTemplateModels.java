package com.darklordempeor.jobsdb.application.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class JobTemplateModels {
    private JobTemplateModels() {}

    public record JobTemplateView(
            UUID id,
            UUID employerId,
            String name,
            String title,
            String description,
            String location,
            BigDecimal salaryMin,
            BigDecimal salaryMax,
            String salaryCurrency,
            String employmentType,
            String workMode,
            Instant createdAt) {}

    public record CreateJobTemplateCommand(
            String name,
            String title,
            String description,
            String location,
            BigDecimal salaryMin,
            BigDecimal salaryMax,
            String salaryCurrency,
            String employmentType,
            String workMode) {}
}
