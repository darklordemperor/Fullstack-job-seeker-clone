package com.darklordempeor.jobsdb.application.usecase.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.AdminMetricsModels.PlatformOverview;
import com.darklordempeor.jobsdb.application.port.AdminMetricsPort;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class AdminMetricsUseCaseTest {
    @Test
    void delegatesOverviewToPort() {
        AdminMetricsPort port = mock(AdminMetricsPort.class);
        PlatformOverview expected = new PlatformOverview(12, 4, 1, 2, 0, 15, 3);
        when(port.loadOverview()).thenReturn(expected);
        when(port.recoverStuckEmails()).thenReturn(3);
        UUID adminId = UUID.randomUUID();
        UUID outboxId = UUID.randomUUID();
        when(port.queueDiagnosticEmail(adminId)).thenReturn(outboxId);
        AdminMetricsUseCase useCase = new AdminMetricsUseCase(port);
        assertThat(useCase.overview()).isEqualTo(expected);
        assertThat(useCase.recoverStuckEmails()).isEqualTo(3);
        assertThat(useCase.queueDiagnosticEmail(adminId)).isEqualTo(outboxId);
    }
}
