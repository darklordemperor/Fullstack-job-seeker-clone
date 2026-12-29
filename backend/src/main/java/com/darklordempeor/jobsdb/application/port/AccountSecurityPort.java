package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.AccountModels.*;
import com.darklordempeor.jobsdb.domain.model.User;
import java.time.Instant;
import java.util.UUID;

public interface AccountSecurityPort {
    User lockUser(UUID userId);
    long sessionVersion(UUID userId);
    Status status(UUID userId);
    boolean issue(UUID userId, Purpose purpose, String hash, Instant expiresAt, String subject, String body);
    Action consume(String hash, Purpose purpose);
    void verifyEmail(UUID userId);
    void revokeSessions(UUID userId);
}
