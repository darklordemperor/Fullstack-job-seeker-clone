package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.AdminMetricsModels.PlatformOverview;
import java.util.UUID;

public interface AdminMetricsPort {
    PlatformOverview loadOverview();
    int recoverStuckEmails();
    UUID queueDiagnosticEmail(UUID adminUserId);
}
