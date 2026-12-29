package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.port.DatabaseRetentionPort;
import com.darklordempeor.jobsdb.infrastructure.observability.BusinessMetrics;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class JdbcDatabaseRetentionAdapter implements DatabaseRetentionPort {
    private final JdbcTemplate jdbcTemplate;
    private final BusinessMetrics metrics;

    public JdbcDatabaseRetentionAdapter(JdbcTemplate jdbcTemplate, BusinessMetrics metrics) {
        this.jdbcTemplate = jdbcTemplate;
        this.metrics = metrics;
    }

    @Override
    public int deleteExpiredRefreshTokens(Instant cutoff) {
        OffsetDateTime ts = OffsetDateTime.ofInstant(cutoff, ZoneOffset.UTC);
        int deleted = jdbcTemplate.update(
                "DELETE FROM refresh_tokens WHERE expires_at < ? OR (revoked_at IS NOT NULL AND revoked_at < ?)",
                ts, ts);
        metrics.recordRetentionDeleted("refresh_tokens", deleted);
        return deleted;
    }

    @Override
    public int deleteStaleAccountActions(Instant cutoff) {
        OffsetDateTime ts = OffsetDateTime.ofInstant(cutoff, ZoneOffset.UTC);
        int deleted = jdbcTemplate.update(
                "DELETE FROM account_actions WHERE expires_at < ? OR (consumed_at IS NOT NULL AND consumed_at < ?)",
                ts, ts);
        metrics.recordRetentionDeleted("account_actions", deleted);
        return deleted;
    }

    @Override
    public int deleteOldOutboxEmails(Instant cutoff) {
        OffsetDateTime ts = OffsetDateTime.ofInstant(cutoff, ZoneOffset.UTC);
        int deleted = jdbcTemplate.update(
                "DELETE FROM email_outbox WHERE state IN ('SENT', 'FAILED') AND created_at < ?",
                ts);
        metrics.recordRetentionDeleted("email_outbox", deleted);
        return deleted;
    }
}
