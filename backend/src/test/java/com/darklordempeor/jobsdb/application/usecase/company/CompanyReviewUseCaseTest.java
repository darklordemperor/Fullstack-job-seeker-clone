package com.darklordempeor.jobsdb.application.usecase.company;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.CompanyReviewModels.CompanyReviewItem;
import com.darklordempeor.jobsdb.application.model.CompanyReviewModels.CompanyReviewsSummary;
import com.darklordempeor.jobsdb.application.port.CompanyReviewPort;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class CompanyReviewUseCaseTest {

    private final CompanyReviewPort port = mock(CompanyReviewPort.class);
    private final CompanyReviewUseCase useCase = new CompanyReviewUseCase(port);

    @Test
    void listsCompanyReviewsOrThrowsWhenMissing() {
        UUID empId = UUID.randomUUID();
        UUID viewerId = UUID.randomUUID();
        CompanyReviewsSummary summary = new CompanyReviewsSummary(empId, 4.5, 2, List.of());
        when(port.companyExists(empId)).thenReturn(true);
        when(port.summary(empId, viewerId)).thenReturn(summary);

        assertThat(useCase.list(empId, viewerId)).isEqualTo(summary);

        UUID missing = UUID.randomUUID();
        when(port.companyExists(missing)).thenReturn(false);
        assertThatThrownBy(() -> useCase.list(missing, null)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void savesReviewWithValidationAndTruncation() {
        UUID empId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        when(port.companyExists(empId)).thenReturn(true);
        CompanyReviewItem item = new CompanyReviewItem(UUID.randomUUID(), empId, 5, "Great", "Culture", null, Instant.now(), true);
        when(port.upsert(empId, userId, 5, "a".repeat(140), "b".repeat(1000), null)).thenReturn(item);

        assertThat(useCase.save(empId, userId, 5, "a".repeat(160), "b".repeat(1100), "   ")).isEqualTo(item);

        assertThatThrownBy(() -> useCase.save(empId, userId, 0, "ok", null, null)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> useCase.save(empId, userId, 6, "ok", null, null)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> useCase.save(empId, userId, 4, null, null, null)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> useCase.save(empId, userId, 4, "  ", null, null)).isInstanceOf(IllegalArgumentException.class);

        UUID missing = UUID.randomUUID();
        when(port.companyExists(missing)).thenReturn(false);
        assertThatThrownBy(() -> useCase.save(missing, userId, 4, "Solid", null, null))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void deletesOwnReviewOrThrowsNotFound() {
        UUID empId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        when(port.deleteOwn(empId, userId)).thenReturn(true);

        useCase.deleteOwn(empId, userId);
        verify(port).deleteOwn(empId, userId);

        UUID other = UUID.randomUUID();
        when(port.deleteOwn(other, userId)).thenReturn(false);
        assertThatThrownBy(() -> useCase.deleteOwn(other, userId)).isInstanceOf(ResourceNotFoundException.class);
    }
}
