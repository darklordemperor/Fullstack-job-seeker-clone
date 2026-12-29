package com.darklordempeor.jobsdb.application.usecase.admin;

import com.darklordempeor.jobsdb.application.model.RetentionModels.RetentionSummary;
import com.darklordempeor.jobsdb.application.port.DatabaseRetentionPort;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DatabaseRetentionUseCase {
    private static final Logger log = LoggerFactory.getLogger(DatabaseRetentionUseCase.class);

    private final DatabaseRetentionPort retentionPort;
    private final boolean enabled;
    private final int outboxDays;
    private final int accountActionDays;
    private final Clock clock;

    @Autowired
    public DatabaseRetentionUseCase(
            DatabaseRetentionPort retentionPort,
            @Value("${retention.enabled:true}") boolean enabled,
            @Value("${retention.outbox-days:30}") int outboxDays,
            @Value("${retention.account-action-days:14}") int accountActionDays) {
        this(retentionPort, enabled, outboxDays, accountActionDays, Clock.systemUTC());
    }

    DatabaseRetentionUseCase(
            DatabaseRetentionPort retentionPort,
            boolean enabled,
            int outboxDays,
            int accountActionDays,
            Clock clock) {
        this.retentionPort = retentionPort;
        this.enabled = enabled;
        this.outboxDays = Math.max(1, outboxDays);
        this.accountActionDays = Math.max(1, accountActionDays);
        this.clock = clock;
    }

    @Scheduled(cron = "${retention.cleanup-cron:0 30 3 * * *}")
    public void scheduledCleanup() {
        if (!enabled) {
            return;
        }
        runCleanup();
    }

    @Transactional
    public RetentionSummary runCleanup() {
        Instant now = clock.instant();
        int deletedRefreshTokens = retentionPort.deleteExpiredRefreshTokens(now);
        int deletedAccountActions = retentionPort.deleteStaleAccountActions(now.minus(Duration.ofDays(accountActionDays)));
        int deletedOutboxEmails = retentionPort.deleteOldOutboxEmails(now.minus(Duration.ofDays(outboxDays)));
        RetentionSummary summary = new RetentionSummary(deletedRefreshTokens, deletedAccountActions, deletedOutboxEmails);
        if (summary.totalDeleted() > 0) {
            log.info(
                    "db_retention_cleanup refreshTokens={} accountActions={} outboxEmails={}",
                    deletedRefreshTokens,
                    deletedAccountActions,
                    deletedOutboxEmails);
        }
        return summary;
    }
}
