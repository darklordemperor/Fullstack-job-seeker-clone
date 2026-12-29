package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.CandidateDataExportModels.CandidateDataExport;
import com.darklordempeor.jobsdb.application.port.CandidateDataExportPort;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcCandidateDataExportAdapter implements CandidateDataExportPort {
    private final JdbcTemplate jdbc;

    public JdbcCandidateDataExportAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public CandidateDataExport exportForCandidate(UUID candidateId) {
        Map<String, Object> profile = jdbc.query(
                "select full_name, phone, location, summary from job_seeker_profiles where user_id = ?",
                (rs, n) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("fullName", rs.getString("full_name"));
                    m.put("phone", rs.getString("phone"));
                    m.put("location", rs.getString("location"));
                    m.put("summary", rs.getString("summary"));
                    return m;
                },
                candidateId).stream().findFirst().orElse(Map.of());

        Map<String, Object> links = jdbc.query(
                "select portfolio_url, github_url, linkedin_url from candidate_portfolio_links where candidate_id = ?",
                (rs, n) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("portfolioUrl", rs.getString("portfolio_url"));
                    m.put("githubUrl", rs.getString("github_url"));
                    m.put("linkedinUrl", rs.getString("linkedin_url"));
                    return m;
                },
                candidateId).stream().findFirst().orElse(Map.of());

        List<Map<String, Object>> applications = jdbc.query(
                """
                select a.id, a.job_id, j.title as job_title, a.status, a.applied_at
                from applications a
                join jobs j on j.id = a.job_id
                where a.job_seeker_id = ?
                order by a.applied_at desc
                """,
                (rs, n) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", rs.getObject("id", UUID.class));
                    m.put("jobId", rs.getObject("job_id", UUID.class));
                    m.put("jobTitle", rs.getString("job_title"));
                    m.put("status", rs.getString("status"));
                    m.put("appliedAt", rs.getTimestamp("applied_at").toInstant());
                    return m;
                },
                candidateId);

        List<Map<String, Object>> savedJobs = jdbc.query(
                """
                select s.job_id, j.title as job_title, s.saved_at
                from saved_jobs s
                join jobs j on j.id = s.job_id
                where s.job_seeker_id = ?
                order by s.saved_at desc
                """,
                (rs, n) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("jobId", rs.getObject("job_id", UUID.class));
                    m.put("jobTitle", rs.getString("job_title"));
                    m.put("savedAt", rs.getTimestamp("saved_at").toInstant());
                    return m;
                },
                candidateId);

        return new CandidateDataExport(candidateId, Instant.now(), profile, links, applications, savedJobs);
    }
}
