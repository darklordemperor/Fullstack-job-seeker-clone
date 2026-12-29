package com.darklordempeor.jobsdb.application.port;

import java.time.Instant;

public interface DatabaseRetentionPort {
    int deleteExpiredRefreshTokens(Instant cutoff);

    int deleteStaleAccountActions(Instant cutoff);

    int deleteOldOutboxEmails(Instant cutoff);
}
