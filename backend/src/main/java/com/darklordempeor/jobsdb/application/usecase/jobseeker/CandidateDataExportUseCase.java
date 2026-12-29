package com.darklordempeor.jobsdb.application.usecase.jobseeker;

import com.darklordempeor.jobsdb.application.model.CandidateDataExportModels.CandidateDataExport;
import com.darklordempeor.jobsdb.application.port.CandidateDataExportPort;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CandidateDataExportUseCase {
    private final CandidateDataExportPort port;

    public CandidateDataExportUseCase(CandidateDataExportPort port) {
        this.port = port;
    }

    public CandidateDataExport export(UUID candidateId) {
        return port.exportForCandidate(candidateId);
    }
}
