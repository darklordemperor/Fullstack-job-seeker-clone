package com.darklordempeor.jobsdb.infrastructure.observability;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.health.contributor.Health;
import org.springframework.boot.health.contributor.Status;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.jdbc.core.JdbcTemplate;

class PlatformHealthIndicatorTest {

    @Test
    void reportsUpWithOutboxCountsWhenUploadDirWritable(@TempDir Path tempDir) {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        when(jdbc.queryForObject("SELECT COUNT(*) FROM email_outbox WHERE state = 'QUEUED'", Long.class)).thenReturn(3L);
        when(jdbc.queryForObject("SELECT COUNT(*) FROM email_outbox WHERE state = 'FAILED'", Long.class)).thenReturn(1L);

        PlatformHealthIndicator indicator = new PlatformHealthIndicator(jdbc, tempDir);
        Health health = indicator.health();

        assertThat(health.getStatus()).isEqualTo(Status.UP);
        assertThat(health.getDetails())
                .containsEntry("uploadDirectoryWritable", true)
                .containsEntry("outboxQueued", 3L)
                .containsEntry("outboxFailed", 1L);
    }

    @Test
    void reportsDownWhenDatabaseQueryFails(@TempDir Path tempDir) {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        when(jdbc.queryForObject(anyString(), eq(Long.class)))
                .thenThrow(new DataAccessResourceFailureException("db unavailable"));

        PlatformHealthIndicator indicator = new PlatformHealthIndicator(jdbc, tempDir);
        Health health = indicator.health();

        assertThat(health.getStatus()).isEqualTo(Status.DOWN);
        assertThat(health.getDetails()).containsEntry("outboxCheck", "failed");
    }

    @Test
    void reportsDownWhenUploadPathIsRegularFile(@TempDir Path tempDir) throws Exception {
        Path file = tempDir.resolve("not-a-directory.txt");
        Files.writeString(file, "x");
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        when(jdbc.queryForObject(anyString(), eq(Long.class))).thenReturn(0L);

        PlatformHealthIndicator indicator = new PlatformHealthIndicator(jdbc, file);
        Health health = indicator.health();

        assertThat(health.getStatus()).isEqualTo(Status.DOWN);
        assertThat(health.getDetails()).containsEntry("uploadDirectoryWritable", false);
    }
}
