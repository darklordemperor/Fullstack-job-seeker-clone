package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.CandidateLinksModels.CandidateLinksView;
import com.darklordempeor.jobsdb.application.port.CandidateLinksPort;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcCandidateLinksAdapter implements CandidateLinksPort {
    private final JdbcTemplate jdbc;

    public JdbcCandidateLinksAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<CandidateLinksView> findByCandidateId(UUID candidateId) {
        return jdbc.query(
                """
                select portfolio_url, github_url, linkedin_url, updated_at
                from candidate_portfolio_links
                where candidate_id = ?
                """,
                (rs, rowNum) -> new CandidateLinksView(
                        rs.getString("portfolio_url"),
                        rs.getString("github_url"),
                        rs.getString("linkedin_url"),
                        rs.getTimestamp("updated_at").toInstant()),
                candidateId).stream().findFirst();
    }

    @Override
    public CandidateLinksView upsert(UUID candidateId, String portfolioUrl, String githubUrl, String linkedinUrl, Instant now) {
        jdbc.update(
                """
                insert into candidate_portfolio_links (candidate_id, portfolio_url, github_url, linkedin_url, updated_at)
                values (?, ?, ?, ?, ?)
                on conflict (candidate_id) do update set
                    portfolio_url = excluded.portfolio_url,
                    github_url = excluded.github_url,
                    linkedin_url = excluded.linkedin_url,
                    updated_at = excluded.updated_at
                """,
                candidateId, portfolioUrl, githubUrl, linkedinUrl, Timestamp.from(now));
        return new CandidateLinksView(portfolioUrl, githubUrl, linkedinUrl, now);
    }

    @Override
    public Optional<UUID> findCandidateIdIfEmployerOwnsApplication(UUID employerId, UUID applicationId) {
        return jdbc.query(
                """
                select a.job_seeker_id
                from applications a
                join jobs j on j.id = a.job_id
                where a.id = ? and j.employer_id = ?
                """,
                (rs, rowNum) -> rs.getObject("job_seeker_id", UUID.class),
                applicationId, employerId).stream().findFirst();
    }
}
