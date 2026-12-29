package com.darklordempeor.jobsdb.application.model;

import java.util.UUID;

public final class ScorecardSummaryModels {
    private ScorecardSummaryModels() {}

    public record ApplicationScorecardSummary(
            UUID applicationId,
            int totalScorecards,
            int finalizedCount,
            Double avgTechnicalSkills,
            Double avgCommunication,
            Double avgProblemSolving,
            Double avgOverall) {}
}
