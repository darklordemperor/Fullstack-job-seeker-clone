package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.AnnouncementModels.AnnouncementView;
import com.darklordempeor.jobsdb.application.port.AnnouncementPort;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class JdbcAnnouncementAdapter implements AnnouncementPort {
    private final JdbcTemplate jdbcTemplate;

    public JdbcAnnouncementAdapter(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public List<AnnouncementView> listActive() {
        return jdbcTemplate.query(
                "SELECT id, title, message, severity, active, created_at FROM platform_announcements WHERE active = true ORDER BY created_at DESC LIMIT 5",
                this::mapRow);
    }

    @Override
    public List<AnnouncementView> listAll() {
        return jdbcTemplate.query(
                "SELECT id, title, message, severity, active, created_at FROM platform_announcements ORDER BY created_at DESC LIMIT 50",
                this::mapRow);
    }

    @Override
    public AnnouncementView create(UUID adminId, String title, String message, String severity) {
        UUID id = UUID.randomUUID();
        jdbcTemplate.update(
                "INSERT INTO platform_announcements (id, title, message, severity, active, created_by) VALUES (?, ?, ?, ?, true, ?)",
                id, title, message, severity, adminId);
        return jdbcTemplate.queryForObject(
                "SELECT id, title, message, severity, active, created_at FROM platform_announcements WHERE id = ?",
                this::mapRow, id);
    }

    @Override
    public boolean deactivate(UUID id) {
        return jdbcTemplate.update(
                "UPDATE platform_announcements SET active = false WHERE id = ? AND active = true",
                id) > 0;
    }

    private AnnouncementView mapRow(ResultSet rs, int rowNum) throws SQLException {
        Timestamp ts = rs.getTimestamp("created_at");
        return new AnnouncementView(
                rs.getObject("id", UUID.class),
                rs.getString("title"),
                rs.getString("message"),
                rs.getString("severity"),
                rs.getBoolean("active"),
                ts == null ? Instant.now() : ts.toInstant());
    }
}
