package com.darklordempeor.jobsdb.application.usecase.employer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.JobInsightsModels.SalaryInsights;
import com.darklordempeor.jobsdb.application.model.JobInsightsModels.SimilarJobSummary;
import com.darklordempeor.jobsdb.application.port.JobInsightsPort;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JobInsightsUseCaseTest {

    private final JobInsightsPort port = mock(JobInsightsPort.class);
    private final JobInsightsUseCase useCase = new JobInsightsUseCase(port);

    @Test
    void returnsSalaryInsightsOrThrowsWhenMissing() {
        UUID jobId = UUID.randomUUID();
        SalaryInsights sample = new SalaryInsights("THB", 5, 45000, 70000, 120000, "Bangkok");
        when(port.salaryInsightsForJob(jobId)).thenReturn(Optional.of(sample));

        assertThat(useCase.salaryInsights(jobId)).isEqualTo(sample);

        UUID missing = UUID.randomUUID();
        when(port.salaryInsightsForJob(missing)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> useCase.salaryInsights(missing))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void clampsSimilarJobsLimitBetweenOneAndEight() {
        UUID jobId = UUID.randomUUID();
        SimilarJobSummary item = new SimilarJobSummary(UUID.randomUUID(), "Backend", "Acme", "Bangkok", "FULL_TIME", "HYBRID", 60000, 90000, "THB");
        when(port.findSimilarJobs(jobId, 1)).thenReturn(List.of(item));
        when(port.findSimilarJobs(jobId, 8)).thenReturn(List.of(item));
        when(port.findSimilarJobs(jobId, 4)).thenReturn(List.of(item));

        assertThat(useCase.similarJobs(jobId, 0)).hasSize(1);
        assertThat(useCase.similarJobs(jobId, 50)).hasSize(1);
        assertThat(useCase.similarJobs(jobId, 4)).hasSize(1);
        verify(port).findSimilarJobs(jobId, 1);
        verify(port).findSimilarJobs(jobId, 8);
        verify(port).findSimilarJobs(jobId, 4);
    }
}
