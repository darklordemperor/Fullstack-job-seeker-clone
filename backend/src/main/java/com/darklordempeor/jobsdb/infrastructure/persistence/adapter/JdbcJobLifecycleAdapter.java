package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.port.JobLifecyclePort;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcJobLifecycleAdapter implements JobLifecyclePort {
    private final JdbcTemplate jdbc;

    public JdbcJobLifecycleAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public int closeExpiredActiveJobs(Instant now) {
        return jdbc.update(
                "update jobs set status = 'CLOSED' where status = 'ACTIVE' and expires_at is not null and expires_at <= ?",
                Timestamp.from(now));
    }

    @Override
    public void setExpiration(UUID jobId, Instant expiresAt) {
        jdbc.update(
                "update jobs set expires_at = ? where id = ?",
                expiresAt == null ? null : Timestamp.from(expiresAt),
                jobId);
    }

    @Override
    public Optional<Instant> getExpiration(UUID jobId) {
        return jdbc.query(
                "select expires_at from jobs where id = ?",
                (rs, rowNum) -> {
                    Timestamp ts = rs.getTimestamp("expires_at");
                    return ts == null ? null : ts.toInstant();
                },
                jobId).stream().filter(java.util.Objects::nonNull).findFirst();
    }
}
