package com.darklordempeor.jobsdb.application.usecase.interview;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.ScorecardSummaryModels.ApplicationScorecardSummary;
import com.darklordempeor.jobsdb.application.port.ApplicationScorecardSummaryPort;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ApplicationScorecardSummaryUseCaseTest {
    private final ApplicationScorecardSummaryPort port = mock(ApplicationScorecardSummaryPort.class);
    private final ApplicationScorecardSummaryUseCase useCase = new ApplicationScorecardSummaryUseCase(port);
    private final UUID employerId = UUID.randomUUID();
    private final UUID applicationId = UUID.randomUUID();

    @Test
    void rejectsNonOwnerEmployer() {
        when(port.employerOwnsApplication(employerId, applicationId)).thenReturn(false);
        assertThatThrownBy(() -> useCase.summarize(employerId, applicationId))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void returnsEmptySummaryWhenNoScorecardsExist() {
        when(port.employerOwnsApplication(employerId, applicationId)).thenReturn(true);
        when(port.aggregateForApplication(applicationId)).thenReturn(Optional.empty());
        ApplicationScorecardSummary s = useCase.summarize(employerId, applicationId);
        assertThat(s.totalScorecards()).isZero();
        assertThat(s.avgOverall()).isNull();
    }

    @Test
    void computesRoundedAveragesAndOverallScore() {
        when(port.employerOwnsApplication(employerId, applicationId)).thenReturn(true);
        when(port.aggregateForApplication(applicationId)).thenReturn(Optional.of(
                new ApplicationScorecardSummary(applicationId, 2, 1, 4.333, 5.0, null, null)));
        ApplicationScorecardSummary s = useCase.summarize(employerId, applicationId);
        assertThat(s.avgTechnicalSkills()).isEqualTo(4.33);
        assertThat(s.avgCommunication()).isEqualTo(5.0);
        assertThat(s.avgProblemSolving()).isNull();
        assertThat(s.avgOverall()).isEqualTo(4.67);
    }
}
