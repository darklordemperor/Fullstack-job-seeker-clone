package com.darklordempeor.jobsdb.application.usecase.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.RetentionModels.RetentionSummary;
import com.darklordempeor.jobsdb.application.port.DatabaseRetentionPort;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class DatabaseRetentionUseCaseTest {

    @Test
    void runsCleanupWithExpectedCutoffs() {
        DatabaseRetentionPort port = mock(DatabaseRetentionPort.class);
        Instant now = Instant.parse("2026-05-01T03:30:00Z");
        Clock clock = Clock.fixed(now, ZoneOffset.UTC);
        when(port.deleteExpiredRefreshTokens(now)).thenReturn(4);
        when(port.deleteStaleAccountActions(now.minus(Duration.ofDays(14)))).thenReturn(2);
        when(port.deleteOldOutboxEmails(now.minus(Duration.ofDays(30)))).thenReturn(7);

        DatabaseRetentionUseCase useCase = new DatabaseRetentionUseCase(port, true, 30, 14, clock);
        RetentionSummary summary = useCase.runCleanup();

        assertThat(summary.deletedRefreshTokens()).isEqualTo(4);
        assertThat(summary.deletedAccountActions()).isEqualTo(2);
        assertThat(summary.deletedOutboxEmails()).isEqualTo(7);
        assertThat(summary.totalDeleted()).isEqualTo(13);
    }

    @Test
    void scheduledCleanupSkipsWhenDisabled() {
        DatabaseRetentionPort port = mock(DatabaseRetentionPort.class);
        DatabaseRetentionUseCase useCase = new DatabaseRetentionUseCase(port, false, 30, 14);

        useCase.scheduledCleanup();

        verify(port, never()).deleteExpiredRefreshTokens(any());
        verify(port, never()).deleteStaleAccountActions(any());
        verify(port, never()).deleteOldOutboxEmails(any());
    }

    @Test
    void scheduledCleanupRunsWhenEnabledAndHandlesZeroDeleted() {
        DatabaseRetentionPort port = mock(DatabaseRetentionPort.class);
        when(port.deleteExpiredRefreshTokens(any())).thenReturn(0);
        when(port.deleteStaleAccountActions(any())).thenReturn(0);
        when(port.deleteOldOutboxEmails(any())).thenReturn(0);

        DatabaseRetentionUseCase useCase = new DatabaseRetentionUseCase(port, true, 0, 0);
        useCase.scheduledCleanup();

        verify(port).deleteExpiredRefreshTokens(any());
        verify(port).deleteStaleAccountActions(any());
        verify(port).deleteOldOutboxEmails(any());
    }
}
