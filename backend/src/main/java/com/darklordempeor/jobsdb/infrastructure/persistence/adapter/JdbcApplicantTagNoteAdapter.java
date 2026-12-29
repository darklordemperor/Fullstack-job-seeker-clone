package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.port.ApplicantTagNotePort;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcApplicantTagNoteAdapter implements ApplicantTagNotePort {
    private final JdbcTemplate jdbc;

    public JdbcApplicantTagNoteAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<Owners> findOwners(UUID applicationId) {
        return jdbc.query(
                """
                select a.id, j.employer_id, a.job_seeker_id
                from applications a
                join jobs j on j.id = a.job_id
                where a.id = ?
                """,
                (rs, rowNum) -> new Owners(
                        rs.getObject("id", UUID.class),
                        rs.getObject("employer_id", UUID.class),
                        rs.getObject("job_seeker_id", UUID.class)),
                applicationId).stream().findFirst();
    }

    @Override
    public List<String> listTags(UUID applicationId) {
        return jdbc.queryForList(
                "select tag from applicant_tags where application_id = ? order by tag asc",
                String.class,
                applicationId);
    }

    @Override
    public Map<UUID, List<String>> listTagsByJob(UUID employerId, UUID jobId) {
        Map<UUID, List<String>> grouped = new LinkedHashMap<>();
        jdbc.query(
                """
                select t.application_id, t.tag
                from applicant_tags t
                join applications a on a.id = t.application_id
                join jobs j on j.id = a.job_id
                where a.job_id = ? and j.employer_id = ?
                order by t.tag asc
                """,
                rs -> {
                    UUID appId = rs.getObject("application_id", UUID.class);
                    grouped.computeIfAbsent(appId, k -> new ArrayList<>()).add(rs.getString("tag"));
                },
                jobId, employerId);
        return grouped;
    }

    @Override
    public void addTag(UUID applicationId, UUID employerId, String tag, Instant now) {
        jdbc.update(
                """
                insert into applicant_tags (application_id, employer_id, tag, created_at)
                values (?, ?, ?, ?)
                on conflict (application_id, tag) do nothing
                """,
                applicationId, employerId, tag, Timestamp.from(now));
    }

    @Override
    public void removeTag(UUID applicationId, String tag) {
        jdbc.update("delete from applicant_tags where application_id = ? and tag = ?", applicationId, tag);
    }

    @Override
    public Optional<String> getCandidateNote(UUID applicationId) {
        return jdbc.query(
                "select note from candidate_application_notes where application_id = ?",
                (rs, rowNum) -> rs.getString("note"),
                applicationId).stream().findFirst();
    }

    @Override
    public void saveCandidateNote(UUID applicationId, UUID candidateId, String note, Instant now) {
        jdbc.update(
                """
                insert into candidate_application_notes (application_id, candidate_id, note, updated_at)
                values (?, ?, ?, ?)
                on conflict (application_id)
                do update set note = excluded.note, updated_at = excluded.updated_at
                """,
                applicationId, candidateId, note, Timestamp.from(now));
    }
}
