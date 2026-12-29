package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.AdminMetricsModels.PlatformOverview;

public interface AdminMetricsPort {
    PlatformOverview loadOverview();
    int recoverStuckEmails();
}
