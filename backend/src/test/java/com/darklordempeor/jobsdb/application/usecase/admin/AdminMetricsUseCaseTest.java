package com.darklordempeor.jobsdb.application.usecase.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.AdminMetricsModels.PlatformOverview;
import com.darklordempeor.jobsdb.application.port.AdminMetricsPort;
import org.junit.jupiter.api.Test;

class AdminMetricsUseCaseTest {
    @Test
    void delegatesOverviewToPort() {
        AdminMetricsPort port = mock(AdminMetricsPort.class);
        PlatformOverview expected = new PlatformOverview(12, 4, 1, 2, 0, 15, 3);
        when(port.loadOverview()).thenReturn(expected);
        assertThat(new AdminMetricsUseCase(port).overview()).isEqualTo(expected);
    }
}
