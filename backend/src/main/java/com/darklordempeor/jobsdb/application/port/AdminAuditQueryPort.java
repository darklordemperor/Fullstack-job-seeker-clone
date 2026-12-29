package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.AdminAuditModels;
import com.darklordempeor.jobsdb.application.model.HiringModels;

public interface AdminAuditQueryPort {
    HiringModels.Page<AdminAuditModels.AuditEntry> listAuditLogs(String actionFilter, int page, int size);

    AdminAuditModels.SystemHealthSummary systemHealth();
}
