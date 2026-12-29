package com.darklordempeor.jobsdb.application.usecase.company;

import com.darklordempeor.jobsdb.application.model.CompanyReviewModels.CompanyReviewItem;
import com.darklordempeor.jobsdb.application.model.CompanyReviewModels.CompanyReviewsSummary;
import com.darklordempeor.jobsdb.application.port.CompanyReviewPort;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CompanyReviewUseCase {
    private final CompanyReviewPort port;

    public CompanyReviewUseCase(CompanyReviewPort port) {
        this.port = port;
    }

    @Transactional(readOnly = true)
    public CompanyReviewsSummary list(UUID employerId, UUID viewerId) {
        if (!port.companyExists(employerId)) {
            throw new ResourceNotFoundException("Company not found");
        }
        return port.summary(employerId, viewerId);
    }

    @Transactional
    public CompanyReviewItem save(UUID employerId, UUID reviewerId, int rating, String rawTitle, String rawPros, String rawCons) {
        if (rating < 1 || rating > 5) {
            throw new IllegalArgumentException("Rating must be between 1 and 5");
        }
        String title = normalize(rawTitle, 140);
        if (title == null) {
            throw new IllegalArgumentException("Review title is required");
        }
        if (!port.companyExists(employerId)) {
            throw new ResourceNotFoundException("Company not found");
        }
        return port.upsert(employerId, reviewerId, rating, title, normalize(rawPros, 1000), normalize(rawCons, 1000));
    }

    @Transactional
    public void deleteOwn(UUID employerId, UUID reviewerId) {
        if (!port.deleteOwn(employerId, reviewerId)) {
            throw new ResourceNotFoundException("Review not found");
        }
    }

    private String normalize(String raw, int maxLen) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String trimmed = raw.trim();
        return trimmed.length() > maxLen ? trimmed.substring(0, maxLen) : trimmed;
    }
}
