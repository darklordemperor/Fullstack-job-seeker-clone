package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.ScorecardSummaryModels.ApplicationScorecardSummary;
import java.util.Optional;
import java.util.UUID;

public interface ApplicationScorecardSummaryPort {
    boolean employerOwnsApplication(UUID employerId, UUID applicationId);
    Optional<ApplicationScorecardSummary> aggregateForApplication(UUID applicationId);
}
