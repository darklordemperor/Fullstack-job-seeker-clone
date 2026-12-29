package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.ScorecardSummaryModels.ApplicationScorecardSummary;
import com.darklordempeor.jobsdb.application.port.ApplicationScorecardSummaryPort;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcApplicationScorecardSummaryAdapter implements ApplicationScorecardSummaryPort {
    private final JdbcTemplate jdbc;

    public JdbcApplicationScorecardSummaryAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public boolean employerOwnsApplication(UUID employerId, UUID applicationId) {
        Integer count = jdbc.queryForObject(
                """
                select count(*) from applications a
                join jobs j on j.id = a.job_id
                where a.id = ? and j.employer_id = ?
                """,
                Integer.class, applicationId, employerId);
        return count != null && count > 0;
    }

    @Override
    public Optional<ApplicationScorecardSummary> aggregateForApplication(UUID applicationId) {
        return jdbc.query(
                """
                select count(*) as total_count,
                       count(*) filter (where s.status = 'FINALIZED') as finalized_count,
                       avg(s.technical_skills)::double precision as avg_tech,
                       avg(s.communication)::double precision as avg_comm,
                       avg(s.problem_solving)::double precision as avg_ps
                from interview_scorecards s
                join interviews i on i.id = s.interview_id
                where i.application_id = ?
                """,
                (rs, rowNum) -> {
                    int total = rs.getInt("total_count");
                    int finalized = rs.getInt("finalized_count");
                    Double tech = rs.getObject("avg_tech") == null ? null : rs.getDouble("avg_tech");
                    Double comm = rs.getObject("avg_comm") == null ? null : rs.getDouble("avg_comm");
                    Double ps = rs.getObject("avg_ps") == null ? null : rs.getDouble("avg_ps");
                    return new ApplicationScorecardSummary(applicationId, total, finalized, tech, comm, ps, null);
                },
                applicationId).stream().findFirst();
    }
}
