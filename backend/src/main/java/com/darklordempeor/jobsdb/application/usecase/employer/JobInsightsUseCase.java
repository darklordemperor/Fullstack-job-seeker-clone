package com.darklordempeor.jobsdb.application.usecase.employer;

import com.darklordempeor.jobsdb.application.model.JobInsightsModels.SalaryInsights;
import com.darklordempeor.jobsdb.application.model.JobInsightsModels.SimilarJobSummary;
import com.darklordempeor.jobsdb.application.port.JobInsightsPort;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class JobInsightsUseCase {
    private final JobInsightsPort insightsPort;

    public JobInsightsUseCase(JobInsightsPort insightsPort) {
        this.insightsPort = insightsPort;
    }

    @Transactional(readOnly = true)
    public SalaryInsights salaryInsights(UUID jobId) {
        return insightsPort.salaryInsightsForJob(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));
    }

    @Transactional(readOnly = true)
    public List<SimilarJobSummary> similarJobs(UUID jobId, int limit) {
        int clamped = Math.max(1, Math.min(limit, 8));
        return insightsPort.findSimilarJobs(jobId, clamped);
    }
}
