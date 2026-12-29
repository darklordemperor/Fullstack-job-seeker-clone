package com.darklordempeor.jobsdb.infrastructure.observability;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.jdbc.core.JdbcTemplate;

class BusinessMetricsTest {

    @Test
    void registersGaugesAndIncrementsCounters() {
        SimpleMeterRegistry registry = new SimpleMeterRegistry();
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        when(jdbc.queryForObject("SELECT COUNT(*) FROM jobs WHERE status = 'ACTIVE'", Long.class)).thenReturn(20L);
        when(jdbc.queryForObject("SELECT COUNT(*) FROM email_outbox WHERE state = 'QUEUED'", Long.class)).thenReturn(2L);
        when(jdbc.queryForObject("SELECT COUNT(*) FROM email_outbox WHERE state = 'FAILED'", Long.class)).thenReturn(0L);

        BusinessMetrics metrics = new BusinessMetrics(registry, jdbc);
        metrics.recordJobCreated();
        metrics.recordApplicationSubmitted();
        metrics.recordRetentionDeleted("refresh_tokens", 5);
        metrics.recordRetentionDeleted("account_actions", 0);

        assertThat(registry.get("jobsdb.jobs.active").gauge().value()).isEqualTo(20.0);
        assertThat(registry.get("jobsdb.outbox.queued").gauge().value()).isEqualTo(2.0);
        assertThat(registry.get("jobsdb.outbox.failed").gauge().value()).isEqualTo(0.0);
        assertThat(registry.get("jobsdb.jobs.created.total").counter().count()).isEqualTo(1.0);
        assertThat(registry.get("jobsdb.applications.submitted.total").counter().count()).isEqualTo(1.0);
        assertThat(registry.get("jobsdb.retention.deleted.total").tag("category", "refresh_tokens").counter().count())
                .isEqualTo(5.0);
    }

    @Test
    void gaugeReturnsNegativeOneOnDatabaseError() {
        SimpleMeterRegistry registry = new SimpleMeterRegistry();
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        when(jdbc.queryForObject(anyString(), eq(Long.class)))
                .thenThrow(new DataAccessResourceFailureException("down"));

        BusinessMetrics metrics = new BusinessMetrics(registry, jdbc);

        assertThat(metrics.queryCount("SELECT COUNT(*) FROM jobs")).isEqualTo(-1.0);
    }
}
