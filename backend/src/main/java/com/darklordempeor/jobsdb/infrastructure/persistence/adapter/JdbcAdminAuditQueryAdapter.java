package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.AdminAuditModels.AuditEntry;
import com.darklordempeor.jobsdb.application.model.AdminAuditModels.SystemHealthSummary;
import com.darklordempeor.jobsdb.application.model.HiringModels;
import com.darklordempeor.jobsdb.application.port.AdminAuditQueryPort;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcAdminAuditQueryAdapter implements AdminAuditQueryPort {
    private final JdbcTemplate jdbc;

    public JdbcAdminAuditQueryAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public HiringModels.Page<AuditEntry> listAuditLogs(String actionFilter, int page, int size) {
        boolean hasFilter = actionFilter != null && !actionFilter.isBlank();
        Long total = hasFilter
                ? jdbc.queryForObject("select count(*) from admin_audit_logs where action = ?", Long.class, actionFilter.trim())
                : jdbc.queryForObject("select count(*) from admin_audit_logs", Long.class);
        long totalCount = total == null ? 0L : total;
        int offset = page * size;
        List<AuditEntry> rows = hasFilter
                ? jdbc.query(
                        "select id, actor_user_id, action, target_type, target_id, reason, created_at from admin_audit_logs where action = ? order by created_at desc, id desc limit ? offset ?",
                        (rs, rowNum) -> new AuditEntry(
                                rs.getObject("id", UUID.class),
                                rs.getObject("actor_user_id", UUID.class),
                                rs.getString("action"),
                                rs.getString("target_type"),
                                rs.getObject("target_id", UUID.class),
                                rs.getString("reason"),
                                rs.getTimestamp("created_at").toInstant()),
                        actionFilter.trim(), size, offset)
                : jdbc.query(
                        "select id, actor_user_id, action, target_type, target_id, reason, created_at from admin_audit_logs order by created_at desc, id desc limit ? offset ?",
                        (rs, rowNum) -> new AuditEntry(
                                rs.getObject("id", UUID.class),
                                rs.getObject("actor_user_id", UUID.class),
                                rs.getString("action"),
                                rs.getString("target_type"),
                                rs.getObject("target_id", UUID.class),
                                rs.getString("reason"),
                                rs.getTimestamp("created_at").toInstant()),
                        size, offset);
        return HiringModels.Page.of(rows, totalCount, page, size);
    }

    @Override
    public SystemHealthSummary systemHealth() {
        Long pending = jdbc.queryForObject("select count(*) from mail_outbox where status = 'PENDING'", Long.class);
        Long failed = jdbc.queryForObject("select count(*) from mail_outbox where status = 'FAILED'", Long.class);
        Long audits = jdbc.queryForObject("select count(*) from admin_audit_logs", Long.class);
        return new SystemHealthSummary(
                pending == null ? 0L : pending,
                failed == null ? 0L : failed,
                audits == null ? 0L : audits);
    }
}
