package com.darklordempeor.jobsdb.application.usecase.admin;

import com.darklordempeor.jobsdb.application.model.AdminMetricsModels.PlatformOverview;
import com.darklordempeor.jobsdb.application.port.AdminMetricsPort;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AdminMetricsUseCase {
    private final AdminMetricsPort port;

    public AdminMetricsUseCase(AdminMetricsPort port) {
        this.port = port;
    }

    public PlatformOverview overview() {
        return port.loadOverview();
    }

    @Transactional
    public int recoverStuckEmails() {
        return port.recoverStuckEmails();
    }

    @Transactional
    public UUID queueDiagnosticEmail(UUID adminUserId) {
        return port.queueDiagnosticEmail(adminUserId);
    }
}
