package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.AdminMetricsModels.PlatformOverview;
import com.darklordempeor.jobsdb.application.port.AdminMetricsPort;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcAdminMetricsAdapter implements AdminMetricsPort {
    private final JdbcTemplate jdbc;

    public JdbcAdminMetricsAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public PlatformOverview loadOverview() {
        long activeJobs = count("select count(*) from jobs where status = 'ACTIVE'");
        long closedJobs = count("select count(*) from jobs where status = 'CLOSED'");
        long overdue = count("select count(*) from jobs where status = 'ACTIVE' and expires_at is not null and expires_at <= now()");
        long pendingEmails = count("select count(*) from email_outbox where state = 'QUEUED'");
        long failedEmails = count("select count(*) from email_outbox where state = 'FAILED'");
        long apps7d = count("select count(*) from applications where applied_at >= now() - interval '7 days'");
        long audits7d = count("select count(*) from admin_audit_logs where created_at >= now() - interval '7 days'");
        return new PlatformOverview(activeJobs, closedJobs, overdue, pendingEmails, failedEmails, apps7d, audits7d);
    }

    @Override
    public int recoverStuckEmails() {
        return jdbc.update(
                """
                update email_outbox
                set state = 'QUEUED', lease_id = null, lease_until = null, next_attempt_at = now()
                where state = 'SENDING' and lease_until is not null and lease_until < now() and body is not null
                """);
    }

    @Override
    public UUID queueDiagnosticEmail(UUID adminUserId) {
        String email = jdbc.queryForObject("select email from users where id = ?", String.class, adminUserId);
        UUID outboxId = UUID.randomUUID();
        jdbc.update(
                """
                insert into email_outbox (id, user_id, purpose, recipient, subject, body, state, attempts, next_attempt_at, expires_at)
                values (?, ?, 'ADMIN_DIAGNOSTIC', ?, 'JobsDB SMTP Diagnostic Test', 'This is a diagnostic test email queued from the Admin Dashboard.', 'QUEUED', 0, now(), now() + interval '1 hour')
                """,
                outboxId, adminUserId, email);
        return outboxId;
    }

    private long count(String sql) {
        Long value = jdbc.queryForObject(sql, Long.class);
        return value == null ? 0L : value;
    }
}
