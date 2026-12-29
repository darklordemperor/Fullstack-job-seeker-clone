package com.darklordempeor.jobsdb.application.model;

import java.time.Instant;
import java.util.UUID;

public final class AnnouncementModels {
    private AnnouncementModels() {}

    public record AnnouncementView(
            UUID id,
            String title,
            String message,
            String severity,
            boolean active,
            Instant createdAt) {}
}
