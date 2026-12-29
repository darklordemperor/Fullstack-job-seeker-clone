package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.CompanyHighlightsModels.CompanyHighlightsView;
import com.darklordempeor.jobsdb.application.port.CompanyHighlightsPort;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcCompanyHighlightsAdapter implements CompanyHighlightsPort {
    private final JdbcTemplate jdbc;

    public JdbcCompanyHighlightsAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<CompanyHighlightsView> findByEmployerId(UUID employerId) {
        return jdbc.query(
                """
                select industry, company_size, founded_year, benefits, updated_at
                from company_highlights
                where employer_id = ?
                """,
                (rs, rowNum) -> {
                    String rawBenefits = rs.getString("benefits");
                    List<String> benefits = (rawBenefits == null || rawBenefits.isBlank())
                            ? List.of()
                            : Arrays.stream(rawBenefits.split("\n")).map(String::trim).filter(s -> !s.isEmpty()).toList();
                    Integer year = rs.getObject("founded_year") == null ? null : rs.getInt("founded_year");
                    return new CompanyHighlightsView(
                            rs.getString("industry"),
                            rs.getString("company_size"),
                            year,
                            benefits,
                            rs.getTimestamp("updated_at").toInstant());
                },
                employerId).stream().findFirst();
    }

    @Override
    public CompanyHighlightsView upsert(UUID employerId, String industry, String companySize, Integer foundedYear, List<String> benefits, Instant now) {
        String encoded = String.join("\n", benefits);
        jdbc.update(
                """
                insert into company_highlights (employer_id, industry, company_size, founded_year, benefits, updated_at)
                values (?, ?, ?, ?, ?, ?)
                on conflict (employer_id) do update set
                    industry = excluded.industry,
                    company_size = excluded.company_size,
                    founded_year = excluded.founded_year,
                    benefits = excluded.benefits,
                    updated_at = excluded.updated_at
                """,
                employerId, industry, companySize, foundedYear, encoded, Timestamp.from(now));
        return new CompanyHighlightsView(industry, companySize, foundedYear, benefits, now);
    }
}
