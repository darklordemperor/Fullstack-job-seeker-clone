package com.darklordempeor.jobsdb.application.usecase.interview;

import com.darklordempeor.jobsdb.application.model.ScorecardSummaryModels.ApplicationScorecardSummary;
import com.darklordempeor.jobsdb.application.port.ApplicationScorecardSummaryPort;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ApplicationScorecardSummaryUseCase {
    private final ApplicationScorecardSummaryPort port;

    public ApplicationScorecardSummaryUseCase(ApplicationScorecardSummaryPort port) {
        this.port = port;
    }

    public ApplicationScorecardSummary summarize(UUID employerId, UUID applicationId) {
        if (!port.employerOwnsApplication(employerId, applicationId)) {
            throw new ResourceNotFoundException("Application not found");
        }
        ApplicationScorecardSummary raw = port.aggregateForApplication(applicationId)
                .orElse(new ApplicationScorecardSummary(applicationId, 0, 0, null, null, null, null));
        Double tech = round(raw.avgTechnicalSkills());
        Double comm = round(raw.avgCommunication());
        Double ps = round(raw.avgProblemSolving());
        Double overall = averageOfPresent(tech, comm, ps);
        return new ApplicationScorecardSummary(applicationId, raw.totalScorecards(), raw.finalizedCount(), tech, comm, ps, overall);
    }

    private Double averageOfPresent(Double... values) {
        double sum = 0;
        int count = 0;
        for (Double v : values) {
            if (v != null) {
                sum += v;
                count++;
            }
        }
        return count == 0 ? null : round(sum / count);
    }

    private Double round(Double value) {
        return value == null ? null : BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }
}
