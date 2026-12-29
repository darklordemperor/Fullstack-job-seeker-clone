package com.darklordempeor.jobsdb.application.model;

import java.time.Instant;

public final class NotificationPreferenceModels {
    private NotificationPreferenceModels() {}

    public record NotificationPreferencesView(
            boolean applicationStatus,
            boolean interview,
            boolean offer,
            boolean message,
            boolean jobMatch,
            Instant updatedAt) {}

    public record UpdateNotificationPreferencesCommand(
            boolean applicationStatus,
            boolean interview,
            boolean offer,
            boolean message,
            boolean jobMatch) {}
}
