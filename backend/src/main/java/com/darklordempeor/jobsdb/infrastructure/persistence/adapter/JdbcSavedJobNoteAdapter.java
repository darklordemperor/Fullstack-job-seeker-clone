package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.SavedJobNoteModels.SavedJobNoteView;
import com.darklordempeor.jobsdb.application.port.SavedJobNotePort;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcSavedJobNoteAdapter implements SavedJobNotePort {
    private final JdbcTemplate jdbc;

    public JdbcSavedJobNoteAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<SavedJobNoteView> listByCandidate(UUID candidateId) {
        return jdbc.query(
                """
                select job_id, priority, note, updated_at
                from saved_job_notes
                where candidate_id = ?
                order by updated_at desc
                """,
                (rs, rowNum) -> new SavedJobNoteView(
                        rs.getObject("job_id", UUID.class),
                        rs.getString("priority"),
                        rs.getString("note"),
                        rs.getTimestamp("updated_at").toInstant()),
                candidateId);
    }

    @Override
    public SavedJobNoteView upsert(UUID candidateId, UUID jobId, String priority, String note, Instant now) {
        jdbc.update(
                """
                insert into saved_job_notes (candidate_id, job_id, priority, note, updated_at)
                values (?, ?, ?, ?, ?)
                on conflict (candidate_id, job_id) do update set
                    priority = excluded.priority,
                    note = excluded.note,
                    updated_at = excluded.updated_at
                """,
                candidateId, jobId, priority, note, Timestamp.from(now));
        return new SavedJobNoteView(jobId, priority, note, now);
    }

    @Override
    public void delete(UUID candidateId, UUID jobId) {
        jdbc.update("delete from saved_job_notes where candidate_id = ? and job_id = ?", candidateId, jobId);
    }
}
