package com.darklordempeor.jobsdb.application.usecase.employer;

import com.darklordempeor.jobsdb.application.model.CompanyHighlightsModels.CompanyHighlightsView;
import com.darklordempeor.jobsdb.application.model.CompanyHighlightsModels.UpdateCompanyHighlightsCommand;
import com.darklordempeor.jobsdb.application.port.CompanyHighlightsPort;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class CompanyHighlightsUseCase {
    public static final int MAX_BENEFITS = 12;
    public static final int MAX_BENEFIT_LENGTH = 80;
    private final CompanyHighlightsPort port;

    public CompanyHighlightsUseCase(CompanyHighlightsPort port) {
        this.port = port;
    }

    @Transactional(readOnly = true)
    public CompanyHighlightsView get(UUID employerId) {
        return port.findByEmployerId(employerId)
                .orElse(new CompanyHighlightsView(null, null, null, List.of(), null));
    }

    public CompanyHighlightsView update(UUID employerId, UpdateCompanyHighlightsCommand cmd) {
        String industry = trimOrNull(cmd == null ? null : cmd.industry(), 120, "Industry");
        String size = trimOrNull(cmd == null ? null : cmd.companySize(), 60, "Company size");
        Integer year = cmd == null ? null : cmd.foundedYear();
        if (year != null && (year < 1800 || year > 2100)) {
            throw new DomainException("Founded year must be between 1800 and 2100");
        }
        List<String> benefits = normalizeBenefits(cmd == null ? null : cmd.benefits());
        return port.upsert(employerId, industry, size, year, benefits, Instant.now());
    }

    private String trimOrNull(String raw, int maxLen, String label) {
        if (raw == null || raw.isBlank()) return null;
        String trimmed = raw.trim();
        if (trimmed.length() > maxLen) {
            throw new DomainException(label + " exceeds maximum length of " + maxLen);
        }
        return trimmed;
    }

    private List<String> normalizeBenefits(List<String> raw) {
        if (raw == null) return List.of();
        LinkedHashSet<String> clean = new LinkedHashSet<>();
        for (String item : raw) {
            if (item == null || item.isBlank()) continue;
            String trimmed = item.trim();
            if (trimmed.length() > MAX_BENEFIT_LENGTH) {
                throw new DomainException("Each benefit must be at most 80 characters");
            }
            clean.add(trimmed);
            if (clean.size() > MAX_BENEFITS) {
                throw new DomainException("At most 12 benefits are allowed");
            }
        }
        return List.copyOf(clean);
    }
}
