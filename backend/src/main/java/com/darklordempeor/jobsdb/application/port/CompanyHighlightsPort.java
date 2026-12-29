package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.CompanyHighlightsModels.CompanyHighlightsView;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CompanyHighlightsPort {
    Optional<CompanyHighlightsView> findByEmployerId(UUID employerId);
    CompanyHighlightsView upsert(UUID employerId, String industry, String companySize, Integer foundedYear, List<String> benefits, Instant now);
}
