package com.darklordempeor.jobsdb.application.usecase.employer;

import com.darklordempeor.jobsdb.application.model.DiscoveredCandidate;
import com.darklordempeor.jobsdb.application.model.HiringModels.Page;
import com.darklordempeor.jobsdb.application.port.CandidateDiscoveryPort;
import com.darklordempeor.jobsdb.domain.model.CandidateCriteria;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;

@Service
@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
public class CandidateDiscoveryUseCase {
    private final CandidateDiscoveryPort candidates;
    public CandidateDiscoveryUseCase(CandidateDiscoveryPort candidates) { this.candidates = candidates; }
    public Page<DiscoveredCandidate> search(String query, String location, String skill, int page, int size) {
        return candidates.search(new CandidateCriteria(query, location, skill), Math.max(0, page), Math.max(1, Math.min(20, size)));
    }
    public DiscoveredCandidate find(UUID id) { return candidates.find(id); }
}
