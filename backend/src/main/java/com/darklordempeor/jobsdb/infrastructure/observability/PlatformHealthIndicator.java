package com.darklordempeor.jobsdb.infrastructure.observability;

import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.health.contributor.Health;
import org.springframework.boot.health.contributor.HealthIndicator;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component("platform")
public class PlatformHealthIndicator implements HealthIndicator {
    private final JdbcTemplate jdbcTemplate;
    private final Path uploadDir;

    @Autowired
    public PlatformHealthIndicator(
            JdbcTemplate jdbcTemplate,
            @Value("${uploads.directory:uploads}") String uploadsDirectory) {
        this(jdbcTemplate, Path.of(uploadsDirectory));
    }

    PlatformHealthIndicator(JdbcTemplate jdbcTemplate, Path uploadDir) {
        this.jdbcTemplate = jdbcTemplate;
        this.uploadDir = uploadDir;
    }

    @Override
    public Health health() {
        boolean uploadWritable = isUploadDirectoryWritable();
        try {
            Long queued = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM email_outbox WHERE state = 'QUEUED'", Long.class);
            Long failed = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM email_outbox WHERE state = 'FAILED'", Long.class);
            long queuedCount = queued == null ? 0L : queued;
            long failedCount = failed == null ? 0L : failed;

            Health.Builder builder = uploadWritable ? Health.up() : Health.down();
            return builder
                    .withDetail("uploadDirectory", uploadDir.toString())
                    .withDetail("uploadDirectoryWritable", uploadWritable)
                    .withDetail("outboxQueued", queuedCount)
                    .withDetail("outboxFailed", failedCount)
                    .build();
        } catch (DataAccessException ex) {
            return Health.down(ex)
                    .withDetail("uploadDirectoryWritable", uploadWritable)
                    .withDetail("outboxCheck", "failed")
                    .build();
        }
    }

    private boolean isUploadDirectoryWritable() {
        try {
            if (!Files.exists(uploadDir)) {
                Files.createDirectories(uploadDir);
            }
            return Files.isDirectory(uploadDir) && Files.isWritable(uploadDir);
        } catch (Exception ex) {
            return false;
        }
    }
}
