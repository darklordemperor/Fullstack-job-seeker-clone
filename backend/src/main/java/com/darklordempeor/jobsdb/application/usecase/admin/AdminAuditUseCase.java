package com.darklordempeor.jobsdb.application.usecase.admin;

import com.darklordempeor.jobsdb.application.model.AdminAuditModels;
import com.darklordempeor.jobsdb.application.model.HiringModels;
import com.darklordempeor.jobsdb.application.port.AdminAuditQueryPort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AdminAuditUseCase {
    private final AdminAuditQueryPort queryPort;

    public AdminAuditUseCase(AdminAuditQueryPort queryPort) {
        this.queryPort = queryPort;
    }

    public HiringModels.Page<AdminAuditModels.AuditEntry> listAuditLogs(String action, int page, int size) {
        int clampedPage = Math.max(0, page);
        int clampedSize = Math.max(1, Math.min(50, size));
        String normalizedAction = (action == null || action.isBlank()) ? null : action.trim();
        return queryPort.listAuditLogs(normalizedAction, clampedPage, clampedSize);
    }

    public AdminAuditModels.SystemHealthSummary systemHealth() {
        return queryPort.systemHealth();
    }
}
