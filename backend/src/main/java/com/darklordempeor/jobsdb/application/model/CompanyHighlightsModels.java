package com.darklordempeor.jobsdb.application.model;

import java.time.Instant;
import java.util.List;

public final class CompanyHighlightsModels {
    private CompanyHighlightsModels() {}

    public record CompanyHighlightsView(
            String industry,
            String companySize,
            Integer foundedYear,
            List<String> benefits,
            Instant updatedAt) {}

    public record UpdateCompanyHighlightsCommand(
            String industry,
            String companySize,
            Integer foundedYear,
            List<String> benefits) {}
}
