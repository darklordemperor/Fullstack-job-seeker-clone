package com.darklordempeor.jobsdb.application.model;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class CompanyReviewModels {
    private CompanyReviewModels() {}

    public record CompanyReviewItem(
            UUID id,
            UUID employerId,
            int rating,
            String title,
            String pros,
            String cons,
            Instant createdAt,
            boolean mine) {}

    public record CompanyReviewsSummary(
            UUID employerId,
            double averageRating,
            long reviewCount,
            List<CompanyReviewItem> reviews) {}
}
