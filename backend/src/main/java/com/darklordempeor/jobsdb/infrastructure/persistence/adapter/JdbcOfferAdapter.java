package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.port.OfferPort;
import com.darklordempeor.jobsdb.domain.model.ApplicationStatus;
import com.darklordempeor.jobsdb.domain.model.JobOffer;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcOfferAdapter implements OfferPort {
    private final JdbcTemplate jdbc;

    public JdbcOfferAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<ApplicationContext> lockApplication(UUID applicationId) {
        return jdbc.query(
                """
                select a.id, a.job_id, j.title, j.employer_id, a.job_seeker_id, a.status
                from applications a
                join jobs j on j.id = a.job_id
                where a.id = ?
                for update of a
                """,
                (rs, rowNum) -> new ApplicationContext(
                        rs.getObject("id", UUID.class),
                        rs.getObject("job_id", UUID.class),
                        rs.getString("title"),
                        rs.getObject("employer_id", UUID.class),
                        rs.getObject("job_seeker_id", UUID.class),
                        ApplicationStatus.valueOf(rs.getString("status"))),
                applicationId).stream().findFirst();
    }

    @Override
    public Optional<StoredOffer> findOffer(UUID offerId) {
        return jdbc.query(
                """
                select o.*, a.job_id, j.title
                from job_offers o
                join applications a on a.id = o.application_id
                join jobs j on j.id = a.job_id
                where o.id = ?
                """,
                (rs, rowNum) -> new StoredOffer(
                        mapOffer(rs),
                        rs.getObject("employer_id", UUID.class),
                        rs.getObject("candidate_id", UUID.class),
                        rs.getObject("job_id", UUID.class),
                        rs.getString("title")),
                offerId).stream().findFirst();
    }

    @Override
    public boolean hasPendingOffer(UUID applicationId) {
        Integer count = jdbc.queryForObject(
                "select count(*) from job_offers where application_id = ? and status = 'PENDING'",
                Integer.class,
                applicationId);
        return count != null && count > 0;
    }

    @Override
    public List<JobOffer> listByApplication(UUID applicationId) {
        return jdbc.query(
                "select * from job_offers where application_id = ? order by created_at desc, id desc",
                (rs, rowNum) -> mapOffer(rs),
                applicationId);
    }

    @Override
    public JobOffer create(JobOffer offer, UUID employerId, UUID candidateId) {
        jdbc.update(
                """
                insert into job_offers (
                    id, application_id, employer_id, candidate_id,
                    salary_amount, currency, start_date, expires_at,
                    terms, status, candidate_note, created_at, responded_at
                ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                offer.id(),
                offer.applicationId(),
                employerId,
                candidateId,
                offer.salaryAmount(),
                offer.currency(),
                Date.valueOf(offer.startDate()),
                Timestamp.from(offer.expiresAt()),
                offer.terms(),
                offer.status().name(),
                offer.candidateNote(),
                Timestamp.from(offer.createdAt()),
                offer.respondedAt() == null ? null : Timestamp.from(offer.respondedAt()));
        return offer;
    }

    @Override
    public JobOffer updateStatus(UUID offerId, JobOffer.Status status, String candidateNote, Instant respondedAt) {
        jdbc.update(
                "update job_offers set status = ?, candidate_note = coalesce(?, candidate_note), responded_at = ? where id = ?",
                status.name(),
                candidateNote,
                Timestamp.from(respondedAt),
                offerId);
        return findOffer(offerId).map(StoredOffer::offer).orElseThrow();
    }

    private JobOffer mapOffer(ResultSet rs) throws SQLException {
        Timestamp responded = rs.getTimestamp("responded_at");
        return new JobOffer(
                rs.getObject("id", UUID.class),
                rs.getObject("application_id", UUID.class),
                rs.getBigDecimal("salary_amount"),
                rs.getString("currency"),
                rs.getDate("start_date").toLocalDate(),
                rs.getTimestamp("expires_at").toInstant(),
                rs.getString("terms"),
                JobOffer.Status.valueOf(rs.getString("status")),
                rs.getString("candidate_note"),
                rs.getTimestamp("created_at").toInstant(),
                responded == null ? null : responded.toInstant());
    }
}
