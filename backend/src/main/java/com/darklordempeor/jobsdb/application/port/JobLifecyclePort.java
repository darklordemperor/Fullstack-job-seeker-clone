package com.darklordempeor.jobsdb.application.port;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface JobLifecyclePort {
    int closeExpiredActiveJobs(Instant now);

    void setExpiration(UUID jobId, Instant expiresAt);

    Optional<Instant> getExpiration(UUID jobId);

    List<UUID> findExpiringSoonJobIds(UUID employerId, Instant now, Instant cutoff);
}
