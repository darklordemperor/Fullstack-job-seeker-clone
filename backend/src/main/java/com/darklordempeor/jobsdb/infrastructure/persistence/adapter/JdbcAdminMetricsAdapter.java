package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.AdminMetricsModels.PlatformOverview;
import com.darklordempeor.jobsdb.application.port.AdminMetricsPort;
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
        long pendingEmails = count("select count(*) from mail_outbox where status = 'PENDING'");
        long failedEmails = count("select count(*) from mail_outbox where status = 'FAILED'");
        long apps7d = count("select count(*) from applications where applied_at >= now() - interval '7 days'");
        long audits7d = count("select count(*) from admin_audit_logs where created_at >= now() - interval '7 days'");
        return new PlatformOverview(activeJobs, closedJobs, overdue, pendingEmails, failedEmails, apps7d, audits7d);
    }

    private long count(String sql) {
        Long value = jdbc.queryForObject(sql, Long.class);
        return value == null ? 0L : value;
    }
}
