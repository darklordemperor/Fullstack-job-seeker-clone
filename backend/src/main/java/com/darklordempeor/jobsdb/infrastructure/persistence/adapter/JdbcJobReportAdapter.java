package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.JobReportModels.JobReportView;
import com.darklordempeor.jobsdb.application.port.JobReportPort;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class JdbcJobReportAdapter implements JobReportPort {
    private static final String BASE_SELECT = """
            SELECT r.id, r.job_id, j.title AS job_title, j.status AS job_status,
                   r.reporter_id, u.email AS reporter_email,
                   r.reason, r.details, r.status, r.resolution_note,
                   r.created_at, r.resolved_at
            FROM job_reports r
            JOIN jobs j ON j.id = r.job_id
            JOIN users u ON u.id = r.reporter_id
            """;

    private final JdbcTemplate jdbcTemplate;

    public JdbcJobReportAdapter(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public boolean activeJobExists(UUID jobId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM jobs WHERE id = ? AND status = 'ACTIVE'", Integer.class, jobId);
        return count != null && count > 0;
    }

    @Override
    public boolean existsByJobAndReporter(UUID jobId, UUID reporterId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM job_reports WHERE job_id = ? AND reporter_id = ?",
                Integer.class, jobId, reporterId);
        return count != null && count > 0;
    }

    @Override
    public JobReportView create(UUID jobId, UUID reporterId, String reason, String details) {
        UUID id = UUID.randomUUID();
        jdbcTemplate.update(
                "INSERT INTO job_reports (id, job_id, reporter_id, reason, details) VALUES (?, ?, ?, ?, ?)",
                id, jobId, reporterId, reason, details);
        return findById(id).orElseThrow();
    }

    @Override
    public List<JobReportView> listByStatus(String status, int limit) {
        if (status == null || "ALL".equals(status)) {
            return jdbcTemplate.query(
                    BASE_SELECT + " ORDER BY r.created_at DESC LIMIT ?",
                    this::mapRow, limit);
        }
        return jdbcTemplate.query(
                BASE_SELECT + " WHERE r.status = ? ORDER BY r.created_at DESC LIMIT ?",
                this::mapRow, status, limit);
    }

    @Override
    public Optional<JobReportView> findById(UUID reportId) {
        List<JobReportView> rows = jdbcTemplate.query(
                BASE_SELECT + " WHERE r.id = ?",
                this::mapRow, reportId);
        return rows.stream().findFirst();
    }

    @Override
    public JobReportView resolve(UUID reportId, UUID adminId, String status, String resolutionNote, boolean closeJob) {
        if (closeJob) {
            jdbcTemplate.update(
                    "UPDATE jobs SET status = 'CLOSED', updated_at = now() WHERE id = (SELECT job_id FROM job_reports WHERE id = ?) AND status <> 'CLOSED'",
                    reportId);
        }
        jdbcTemplate.update(
                "UPDATE job_reports SET status = ?, resolution_note = ?, resolved_by = ?, resolved_at = now() WHERE id = ?",
                status, resolutionNote, adminId, reportId);
        return findById(reportId).orElseThrow();
    }

    private JobReportView mapRow(ResultSet rs, int rowNum) throws SQLException {
        Timestamp createdTs = rs.getTimestamp("created_at");
        Timestamp resolvedTs = rs.getTimestamp("resolved_at");
        Instant createdAt = createdTs == null ? null : createdTs.toInstant();
        Instant resolvedAt = resolvedTs == null ? null : resolvedTs.toInstant();
        return new JobReportView(
                rs.getObject("id", UUID.class),
                rs.getObject("job_id", UUID.class),
                rs.getString("job_title"),
                rs.getString("job_status"),
                rs.getObject("reporter_id", UUID.class),
                rs.getString("reporter_email"),
                rs.getString("reason"),
                rs.getString("details"),
                rs.getString("status"),
                rs.getString("resolution_note"),
                createdAt,
                resolvedAt);
    }
}
