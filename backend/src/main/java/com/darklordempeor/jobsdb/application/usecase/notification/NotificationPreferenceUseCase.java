package com.darklordempeor.jobsdb.application.usecase.notification;

import com.darklordempeor.jobsdb.application.model.NotificationPreferenceModels.NotificationPreferencesView;
import com.darklordempeor.jobsdb.application.model.NotificationPreferenceModels.UpdateNotificationPreferencesCommand;
import com.darklordempeor.jobsdb.application.port.NotificationPreferencePort;
import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class NotificationPreferenceUseCase {
    private final NotificationPreferencePort port;

    public NotificationPreferenceUseCase(NotificationPreferencePort port) {
        this.port = port;
    }

    @Transactional(readOnly = true)
    public NotificationPreferencesView get(UUID userId) {
        return port.findByUserId(userId)
                .orElse(new NotificationPreferencesView(true, true, true, true, true, null));
    }

    public NotificationPreferencesView update(UUID userId, UpdateNotificationPreferencesCommand cmd) {
        UpdateNotificationPreferencesCommand effective = cmd == null
                ? new UpdateNotificationPreferencesCommand(true, true, true, true, true)
                : cmd;
        return port.upsert(
                userId,
                effective.applicationStatus(),
                effective.interview(),
                effective.offer(),
                effective.message(),
                effective.jobMatch(),
                Instant.now());
    }
}
