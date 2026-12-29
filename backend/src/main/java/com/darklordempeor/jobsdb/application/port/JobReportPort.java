package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.JobReportModels.JobReportView;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface JobReportPort {
    boolean activeJobExists(UUID jobId);

    boolean existsByJobAndReporter(UUID jobId, UUID reporterId);

    JobReportView create(UUID jobId, UUID reporterId, String reason, String details);

    List<JobReportView> listByStatus(String status, int limit);

    Optional<JobReportView> findById(UUID reportId);

    JobReportView resolve(UUID reportId, UUID adminId, String status, String resolutionNote, boolean closeJob);
}
