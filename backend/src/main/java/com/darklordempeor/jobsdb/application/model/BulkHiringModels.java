package com.darklordempeor.jobsdb.application.model;

import com.darklordempeor.jobsdb.domain.model.ApplicationStatus;
import java.util.List;
import java.util.UUID;

public final class BulkHiringModels {
    private BulkHiringModels() {}

    public record BulkItem(UUID applicationId, ApplicationStatus expectedStatus) {}

    public record BulkTransitionCommand(List<BulkItem> items, ApplicationStatus status, String reason) {}

    public record BulkFailure(UUID applicationId, String reason) {}

    public record BulkTransitionResult(List<HiringModels.ApplicationView> updated, List<BulkFailure> failed) {}
}
