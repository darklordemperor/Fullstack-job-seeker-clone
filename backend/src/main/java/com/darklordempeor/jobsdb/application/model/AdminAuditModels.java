package com.darklordempeor.jobsdb.application.model;

import java.time.Instant;
import java.util.UUID;

public final class AdminAuditModels {
    private AdminAuditModels() {}

    public record AuditEntry(
            UUID id,
            UUID actorUserId,
            String action,
            String targetType,
            UUID targetId,
            String reason,
            Instant createdAt) {}

    public record SystemHealthSummary(long pendingEmails, long failedEmails, long totalAuditEvents) {}
}
