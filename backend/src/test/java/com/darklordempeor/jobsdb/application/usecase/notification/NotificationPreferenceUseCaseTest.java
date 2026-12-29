package com.darklordempeor.jobsdb.application.usecase.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.NotificationPreferenceModels.NotificationPreferencesView;
import com.darklordempeor.jobsdb.application.model.NotificationPreferenceModels.UpdateNotificationPreferencesCommand;
import com.darklordempeor.jobsdb.application.port.NotificationPreferencePort;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class NotificationPreferenceUseCaseTest {
    private final NotificationPreferencePort port = mock(NotificationPreferencePort.class);
    private final NotificationPreferenceUseCase useCase = new NotificationPreferenceUseCase(port);
    private final UUID userId = UUID.randomUUID();

    @Test
    void defaultsToAllEnabledAndUpdatesExplicitPreferences() {
        when(port.findByUserId(userId)).thenReturn(Optional.empty());
        NotificationPreferencesView def = useCase.get(userId);
        assertThat(def.applicationStatus()).isTrue();
        assertThat(def.jobMatch()).isTrue();

        when(port.upsert(eq(userId), eq(true), eq(false), eq(true), eq(false), eq(true), any()))
                .thenReturn(new NotificationPreferencesView(true, false, true, false, true, Instant.now()));
        NotificationPreferencesView updated = useCase.update(userId, new UpdateNotificationPreferencesCommand(true, false, true, false, true));
        assertThat(updated.interview()).isFalse();
        assertThat(updated.message()).isFalse();

        when(port.upsert(eq(userId), eq(true), eq(true), eq(true), eq(true), eq(true), any()))
                .thenReturn(new NotificationPreferencesView(true, true, true, true, true, Instant.now()));
        assertThat(useCase.update(userId, null).interview()).isTrue();
    }
}
