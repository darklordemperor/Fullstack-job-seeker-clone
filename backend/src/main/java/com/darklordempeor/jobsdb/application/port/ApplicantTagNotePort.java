package com.darklordempeor.jobsdb.application.port;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

public interface ApplicantTagNotePort {
    record Owners(UUID applicationId, UUID employerId, UUID candidateId) {}

    Optional<Owners> findOwners(UUID applicationId);

    List<String> listTags(UUID applicationId);

    Map<UUID, List<String>> listTagsByJob(UUID employerId, UUID jobId);

    void addTag(UUID applicationId, UUID employerId, String tag, Instant now);

    void removeTag(UUID applicationId, String tag);

    Optional<String> getCandidateNote(UUID applicationId);

    void saveCandidateNote(UUID applicationId, UUID candidateId, String note, Instant now);
}
