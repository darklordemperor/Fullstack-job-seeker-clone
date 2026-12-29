package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.JobInsightsModels.SalaryInsights;
import com.darklordempeor.jobsdb.application.model.JobInsightsModels.SimilarJobSummary;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface JobInsightsPort {
    Optional<SalaryInsights> salaryInsightsForJob(UUID jobId);

    List<SimilarJobSummary> findSimilarJobs(UUID jobId, int limit);
}
