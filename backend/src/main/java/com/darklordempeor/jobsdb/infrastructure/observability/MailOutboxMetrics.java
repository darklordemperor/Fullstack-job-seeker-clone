package com.darklordempeor.jobsdb.infrastructure.observability;

import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class MailOutboxMetrics {
    private final JdbcTemplate jdbc;

    public MailOutboxMetrics(JdbcTemplate jdbc, MeterRegistry registry) {
        this.jdbc = jdbc;
        Gauge.builder("jobsdb.mail.outbox.pending", this, m -> m.countByStatus("PENDING"))
                .description("Number of pending emails waiting in the transactional mail outbox")
                .register(registry);
        Gauge.builder("jobsdb.mail.outbox.failed", this, m -> m.countByStatus("FAILED"))
                .description("Number of failed emails in the transactional mail outbox")
                .register(registry);
    }

    double countByStatus(String status) {
        try {
            Long count = jdbc.queryForObject(
                    "select count(*) from mail_outbox where status = ?",
                    Long.class,
                    status);
            return count == null ? 0.0 : count.doubleValue();
        } catch (Exception ignored) {
            return 0.0;
        }
    }
}
