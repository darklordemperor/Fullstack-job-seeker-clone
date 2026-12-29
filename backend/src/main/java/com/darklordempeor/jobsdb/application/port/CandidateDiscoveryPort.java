package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.DiscoveredCandidate;
import com.darklordempeor.jobsdb.application.model.HiringModels.Page;
import com.darklordempeor.jobsdb.domain.model.CandidateCriteria;
import java.util.UUID;

public interface CandidateDiscoveryPort {
    Page<DiscoveredCandidate> search(CandidateCriteria criteria, int page, int size);
    DiscoveredCandidate find(UUID id);
}
