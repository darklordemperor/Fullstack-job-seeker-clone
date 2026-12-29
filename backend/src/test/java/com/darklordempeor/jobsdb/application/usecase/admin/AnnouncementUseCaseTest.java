package com.darklordempeor.jobsdb.application.usecase.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.AnnouncementModels.AnnouncementView;
import com.darklordempeor.jobsdb.application.port.AnnouncementPort;
import com.darklordempeor.jobsdb.application.port.AuditPort;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class AnnouncementUseCaseTest {

    private final AnnouncementPort port = mock(AnnouncementPort.class);
    private final AuditPort audit = mock(AuditPort.class);
    private final AnnouncementUseCase useCase = new AnnouncementUseCase(port, audit);

    @Test
    void listsActiveAndAllAnnouncements() {
        AnnouncementView view = new AnnouncementView(UUID.randomUUID(), "Maintenance", "Window tonight", "MAINTENANCE", true, Instant.now());
        when(port.listActive()).thenReturn(List.of(view));
        when(port.listAll()).thenReturn(List.of(view));

        assertThat(useCase.listActive()).containsExactly(view);
        assertThat(useCase.listAll()).containsExactly(view);
    }

    @Test
    void createsAnnouncementWithDefaultsTruncationAndValidation() {
        UUID adminId = UUID.randomUUID();
        UUID id = UUID.randomUUID();
        AnnouncementView view = new AnnouncementView(id, "T".repeat(120), "M".repeat(500), "INFO", true, Instant.now());
        when(port.create(adminId, "T".repeat(120), "M".repeat(500), "INFO")).thenReturn(view);

        assertThat(useCase.create(adminId, "T".repeat(150), "M".repeat(600), null)).isEqualTo(view);
        verify(audit).audit(adminId, "CREATE_ANNOUNCEMENT", "ANNOUNCEMENT", id, "INFO: " + "T".repeat(120));

        AnnouncementView warn = new AnnouncementView(id, "Notice", "Details", "WARNING", true, Instant.now());
        when(port.create(adminId, "Notice", "Details", "WARNING")).thenReturn(warn);
        assertThat(useCase.create(adminId, " Notice ", " Details ", " warning ")).isEqualTo(warn);
        when(port.create(adminId, "Notice", "Details", "INFO")).thenReturn(warn);
        assertThat(useCase.create(adminId, "Notice", "Details", "   ")).isEqualTo(warn);

        assertThatThrownBy(() -> useCase.create(adminId, null, "msg", "INFO")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> useCase.create(adminId, "title", "  ", "INFO")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> useCase.create(adminId, "title", "msg", "CRITICAL")).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void deactivatesActiveAnnouncementOrThrowsNotFound() {
        UUID adminId = UUID.randomUUID();
        UUID id = UUID.randomUUID();
        when(port.deactivate(id)).thenReturn(true);

        useCase.deactivate(adminId, id);
        verify(audit).audit(adminId, "DEACTIVATE_ANNOUNCEMENT", "ANNOUNCEMENT", id, "deactivated");

        UUID missing = UUID.randomUUID();
        when(port.deactivate(missing)).thenReturn(false);
        assertThatThrownBy(() -> useCase.deactivate(adminId, missing)).isInstanceOf(ResourceNotFoundException.class);
    }
}
