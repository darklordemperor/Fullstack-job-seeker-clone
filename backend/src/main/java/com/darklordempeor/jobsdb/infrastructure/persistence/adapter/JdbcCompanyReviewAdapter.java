package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.CompanyReviewModels.CompanyReviewItem;
import com.darklordempeor.jobsdb.application.model.CompanyReviewModels.CompanyReviewsSummary;
import com.darklordempeor.jobsdb.application.port.CompanyReviewPort;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class JdbcCompanyReviewAdapter implements CompanyReviewPort {
    private final JdbcTemplate jdbcTemplate;

    public JdbcCompanyReviewAdapter(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public boolean companyExists(UUID employerId) {
        Integer count = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*) FROM users u
                JOIN employer_profiles ep ON ep.user_id = u.id
                WHERE u.id = ? AND u.banned = false AND trim(COALESCE(ep.company_name, '')) <> ''
                """,
                Integer.class, employerId);
        return count != null && count > 0;
    }

    @Override
    public CompanyReviewsSummary summary(UUID employerId, UUID viewerId) {
        List<CompanyReviewItem> items = jdbcTemplate.query(
                """
                SELECT id, employer_id, reviewer_id, rating, title, pros, cons, created_at
                FROM company_reviews
                WHERE employer_id = ?
                ORDER BY created_at DESC
                LIMIT 50
                """,
                (rs, rowNum) -> {
                    UUID reviewerId = rs.getObject("reviewer_id", UUID.class);
                    Timestamp ts = rs.getTimestamp("created_at");
                    return new CompanyReviewItem(
                            rs.getObject("id", UUID.class),
                            rs.getObject("employer_id", UUID.class),
                            rs.getInt("rating"),
                            rs.getString("title"),
                            rs.getString("pros"),
                            rs.getString("cons"),
                            ts == null ? Instant.now() : ts.toInstant(),
                            viewerId != null && viewerId.equals(reviewerId));
                },
                employerId);
        Double avg = jdbcTemplate.queryForObject(
                "SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0.0) FROM company_reviews WHERE employer_id = ?",
                Double.class, employerId);
        Long count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM company_reviews WHERE employer_id = ?",
                Long.class, employerId);
        return new CompanyReviewsSummary(
                employerId,
                avg == null ? 0.0 : avg,
                count == null ? 0L : count,
                items);
    }

    @Override
    public CompanyReviewItem upsert(UUID employerId, UUID reviewerId, int rating, String title, String pros, String cons) {
        UUID id = jdbcTemplate.queryForObject(
                """
                INSERT INTO company_reviews (id, employer_id, reviewer_id, rating, title, pros, cons)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (employer_id, reviewer_id)
                DO UPDATE SET rating = EXCLUDED.rating,
                              title = EXCLUDED.title,
                              pros = EXCLUDED.pros,
                              cons = EXCLUDED.cons,
                              updated_at = now()
                RETURNING id
                """,
                UUID.class, UUID.randomUUID(), employerId, reviewerId, rating, title, pros, cons);
        return jdbcTemplate.queryForObject(
                "SELECT id, employer_id, rating, title, pros, cons, created_at FROM company_reviews WHERE id = ?",
                (rs, rowNum) -> new CompanyReviewItem(
                        rs.getObject("id", UUID.class),
                        rs.getObject("employer_id", UUID.class),
                        rs.getInt("rating"),
                        rs.getString("title"),
                        rs.getString("pros"),
                        rs.getString("cons"),
                        rs.getTimestamp("created_at").toInstant(),
                        true),
                id);
    }

    @Override
    public boolean deleteOwn(UUID employerId, UUID reviewerId) {
        return jdbcTemplate.update(
                "DELETE FROM company_reviews WHERE employer_id = ? AND reviewer_id = ?",
                employerId, reviewerId) > 0;
    }
}
