package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.JobTemplateModels.JobTemplateView;
import java.util.List;
import java.util.UUID;

public interface JobTemplatePort {
    List<JobTemplateView> listByEmployer(UUID employerId);
    long countByEmployer(UUID employerId);
    JobTemplateView save(JobTemplateView template);
    boolean deleteByEmployer(UUID employerId, UUID templateId);
}
