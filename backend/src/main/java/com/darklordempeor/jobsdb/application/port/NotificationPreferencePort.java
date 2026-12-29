package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.NotificationPreferenceModels.NotificationPreferencesView;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface NotificationPreferencePort {
    Optional<NotificationPreferencesView> findByUserId(UUID userId);
    NotificationPreferencesView upsert(
            UUID userId,
            boolean applicationStatus,
            boolean interview,
            boolean offer,
            boolean message,
            boolean jobMatch,
            Instant now);
}
