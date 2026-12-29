package com.darklordempeor.jobsdb.infrastructure.observability;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class BusinessMetrics {
    private final JdbcTemplate jdbcTemplate;
    private final MeterRegistry meterRegistry;
    private final Counter jobCreatedCounter;
    private final Counter applicationSubmittedCounter;

    public BusinessMetrics(MeterRegistry meterRegistry, JdbcTemplate jdbcTemplate) {
        this.meterRegistry = meterRegistry;
        this.jdbcTemplate = jdbcTemplate;
        this.jobCreatedCounter = Counter.builder("jobsdb.jobs.created.total")
                .description("Total number of jobs created")
                .register(meterRegistry);
        this.applicationSubmittedCounter = Counter.builder("jobsdb.applications.submitted.total")
                .description("Total number of job applications submitted")
                .register(meterRegistry);

        Gauge.builder("jobsdb.jobs.active", this, m -> m.queryCount("SELECT COUNT(*) FROM jobs WHERE status = 'ACTIVE'"))
                .description("Current number of active job listings")
                .register(meterRegistry);
        Gauge.builder("jobsdb.outbox.queued", this, m -> m.queryCount("SELECT COUNT(*) FROM email_outbox WHERE state = 'QUEUED'"))
                .description("Current number of queued outbound emails")
                .register(meterRegistry);
        Gauge.builder("jobsdb.outbox.failed", this, m -> m.queryCount("SELECT COUNT(*) FROM email_outbox WHERE state = 'FAILED'"))
                .description("Current number of failed outbound emails")
                .register(meterRegistry);
    }

    public void recordJobCreated() {
        jobCreatedCounter.increment();
    }

    public void recordApplicationSubmitted() {
        applicationSubmittedCounter.increment();
    }

    public void recordRetentionDeleted(String category, int count) {
        if (count <= 0) {
            return;
        }
        Counter.builder("jobsdb.retention.deleted.total")
                .description("Total rows purged by scheduled database retention")
                .tag("category", category)
                .register(meterRegistry)
                .increment(count);
    }

    double queryCount(String sql) {
        try {
            Long value = jdbcTemplate.queryForObject(sql, Long.class);
            return value == null ? 0.0 : value.doubleValue();
        } catch (DataAccessException ex) {
            return -1.0;
        }
    }
}
