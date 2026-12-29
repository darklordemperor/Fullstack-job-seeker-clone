package com.darklordempeor.jobsdb.application.usecase.employer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.CompanyHighlightsModels.CompanyHighlightsView;
import com.darklordempeor.jobsdb.application.model.CompanyHighlightsModels.UpdateCompanyHighlightsCommand;
import com.darklordempeor.jobsdb.application.port.CompanyHighlightsPort;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

class CompanyHighlightsUseCaseTest {
    private final CompanyHighlightsPort port = mock(CompanyHighlightsPort.class);
    private final CompanyHighlightsUseCase useCase = new CompanyHighlightsUseCase(port);
    private final UUID employerId = UUID.randomUUID();

    @Test
    void getsEmptyOrExistingAndUpdatesValidHighlights() {
        when(port.findByEmployerId(employerId)).thenReturn(Optional.empty());
        assertThat(useCase.get(employerId).benefits()).isEmpty();

        when(port.upsert(eq(employerId), eq("Software"), eq("50-200"), eq(2018), eq(List.of("Health Insurance", "Remote")), any()))
                .thenReturn(new CompanyHighlightsView("Software", "50-200", 2018, List.of("Health Insurance", "Remote"), Instant.now()));
        CompanyHighlightsView saved = useCase.update(employerId, new UpdateCompanyHighlightsCommand(
                " Software ", "50-200", 2018, Arrays.asList("Health Insurance", " ", null, "Remote", "Health Insurance")));
        assertThat(saved.benefits()).containsExactly("Health Insurance", "Remote");

        when(port.upsert(eq(employerId), eq(null), eq(null), eq(null), eq(List.of()), any()))
                .thenReturn(new CompanyHighlightsView(null, null, null, List.of(), Instant.now()));
        assertThat(useCase.update(employerId, null).industry()).isNull();
        assertThat(useCase.update(employerId, new UpdateCompanyHighlightsCommand("  ", "", null, null)).companySize()).isNull();
    }

    @Test
    void validatesYearLengthsAndBenefitLimits() {
        assertThatThrownBy(() -> useCase.update(employerId, new UpdateCompanyHighlightsCommand("x".repeat(121), null, null, null)))
                .isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> useCase.update(employerId, new UpdateCompanyHighlightsCommand(null, null, 1799, null)))
                .isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> useCase.update(employerId, new UpdateCompanyHighlightsCommand(null, null, 2101, null)))
                .isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> useCase.update(employerId, new UpdateCompanyHighlightsCommand(null, null, 2020, List.of("b".repeat(81)))))
                .isInstanceOf(DomainException.class);
        List<String> tooMany = IntStream.rangeClosed(1, 13).mapToObj(i -> "Benefit " + i).toList();
        assertThatThrownBy(() -> useCase.update(employerId, new UpdateCompanyHighlightsCommand(null, null, 2020, tooMany)))
                .isInstanceOf(DomainException.class);
    }
}
