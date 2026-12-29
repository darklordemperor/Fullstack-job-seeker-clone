package com.darklordempeor.jobsdb.application.usecase.hiring;

import com.darklordempeor.jobsdb.application.model.CandidateLinksModels.CandidateLinksView;
import com.darklordempeor.jobsdb.application.model.CandidateLinksModels.UpdateCandidateLinksCommand;
import com.darklordempeor.jobsdb.application.port.CandidateLinksPort;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class CandidateLinksUseCase {
    public static final int MAX_URL_LENGTH = 500;
    private final CandidateLinksPort port;

    public CandidateLinksUseCase(CandidateLinksPort port) {
        this.port = port;
    }

    @Transactional(readOnly = true)
    public CandidateLinksView get(UUID candidateId) {
        return port.findByCandidateId(candidateId)
                .orElse(new CandidateLinksView(null, null, null, null));
    }

    @Transactional(readOnly = true)
    public CandidateLinksView getForEmployerApplication(UUID employerId, UUID applicationId) {
        UUID candidateId = port.findCandidateIdIfEmployerOwnsApplication(employerId, applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        return get(candidateId);
    }

    public CandidateLinksView update(UUID candidateId, UpdateCandidateLinksCommand cmd) {
        String portfolio = normalizeUrl(cmd == null ? null : cmd.portfolioUrl(), "Portfolio URL");
        String github = normalizeUrl(cmd == null ? null : cmd.githubUrl(), "GitHub URL");
        String linkedin = normalizeUrl(cmd == null ? null : cmd.linkedinUrl(), "LinkedIn URL");
        return port.upsert(candidateId, portfolio, github, linkedin, Instant.now());
    }

    private String normalizeUrl(String raw, String label) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String trimmed = raw.trim();
        if (trimmed.length() > MAX_URL_LENGTH) {
            throw new DomainException(label + " exceeds maximum length of 500 characters");
        }
        if (!trimmed.startsWith("https://") && !trimmed.startsWith("http://")) {
            throw new DomainException(label + " must start with http:// or https://");
        }
        return trimmed;
    }
}
