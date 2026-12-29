package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.CandidateDataExportModels.CandidateDataExport;
import java.util.UUID;

public interface CandidateDataExportPort {
    CandidateDataExport exportForCandidate(UUID candidateId);
}
