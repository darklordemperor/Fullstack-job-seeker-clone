package com.darklordempeor.jobsdb.application.usecase.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.AdminAuditModels;
import com.darklordempeor.jobsdb.application.model.HiringModels;
import com.darklordempeor.jobsdb.application.port.AdminAuditQueryPort;
import java.util.List;
import org.junit.jupiter.api.Test;

class AdminAuditUseCaseTest {
    @Test
    void clampsPaginationNormalizesFilterAndReturnsHealth() {
        AdminAuditQueryPort port = mock(AdminAuditQueryPort.class);
        AdminAuditUseCase useCase = new AdminAuditUseCase(port);

        when(port.listAuditLogs(null, 0, 1)).thenReturn(HiringModels.Page.of(List.of(), 0, 0, 1));
        when(port.listAuditLogs("BAN_USER", 2, 50)).thenReturn(HiringModels.Page.of(List.of(), 0, 2, 50));
        when(port.systemHealth()).thenReturn(new AdminAuditModels.SystemHealthSummary(2, 0, 15));

        useCase.listAuditLogs(null, -1, 0);
        verify(port).listAuditLogs(null, 0, 1);

        useCase.listAuditLogs("   ", 0, 1);
        useCase.listAuditLogs("  BAN_USER  ", 2, 200);
        verify(port).listAuditLogs("BAN_USER", 2, 50);

        var health = useCase.systemHealth();
        assertEquals(2L, health.pendingEmails());
        assertEquals(15L, health.totalAuditEvents());
    }
}
