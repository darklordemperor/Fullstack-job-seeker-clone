package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.CandidateLinksModels.CandidateLinksView;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface CandidateLinksPort {
    Optional<CandidateLinksView> findByCandidateId(UUID candidateId);
    CandidateLinksView upsert(UUID candidateId, String portfolioUrl, String githubUrl, String linkedinUrl, Instant now);
    Optional<UUID> findCandidateIdIfEmployerOwnsApplication(UUID employerId, UUID applicationId);
}
