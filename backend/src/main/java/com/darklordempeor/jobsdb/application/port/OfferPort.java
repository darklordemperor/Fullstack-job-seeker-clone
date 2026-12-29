package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.domain.model.ApplicationStatus;
import com.darklordempeor.jobsdb.domain.model.JobOffer;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface OfferPort {
    record ApplicationContext(
            UUID applicationId,
            UUID jobId,
            String jobTitle,
            UUID employerId,
            UUID candidateId,
            ApplicationStatus status) {}

    record StoredOffer(JobOffer offer, UUID employerId, UUID candidateId, UUID jobId, String jobTitle) {}

    Optional<ApplicationContext> lockApplication(UUID applicationId);

    Optional<StoredOffer> findOffer(UUID offerId);

    boolean hasPendingOffer(UUID applicationId);

    List<JobOffer> listByApplication(UUID applicationId);

    JobOffer create(JobOffer offer, UUID employerId, UUID candidateId);

    JobOffer updateStatus(UUID offerId, JobOffer.Status status, String candidateNote, Instant respondedAt);
}
