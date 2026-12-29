package com.darklordempeor.jobsdb.application.model;

import java.time.Instant;

public final class CandidateLinksModels {
    private CandidateLinksModels() {}

    public record CandidateLinksView(
            String portfolioUrl,
            String githubUrl,
            String linkedinUrl,
            Instant updatedAt) {}

    public record UpdateCandidateLinksCommand(
            String portfolioUrl,
            String githubUrl,
            String linkedinUrl) {}
}
