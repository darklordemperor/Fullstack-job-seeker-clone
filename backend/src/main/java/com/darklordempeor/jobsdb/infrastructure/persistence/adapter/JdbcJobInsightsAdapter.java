package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.JobInsightsModels.SalaryInsights;
import com.darklordempeor.jobsdb.application.model.JobInsightsModels.SimilarJobSummary;
import com.darklordempeor.jobsdb.application.port.JobInsightsPort;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class JdbcJobInsightsAdapter implements JobInsightsPort {
    private final JdbcTemplate jdbcTemplate;

    public JdbcJobInsightsAdapter(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public Optional<SalaryInsights> salaryInsightsForJob(UUID jobId) {
        List<JobRef> targetRows = jdbcTemplate.query(
                """
                SELECT j.location, COALESCE(j.salary_currency, 'THB') AS currency
                FROM jobs j
                JOIN users u ON u.id = j.employer_id
                WHERE j.id = ? AND j.status = 'ACTIVE' AND u.banned = false
                """,
                (rs, rowNum) -> new JobRef(rs.getString("location"), rs.getString("currency")),
                jobId);
        if (targetRows.isEmpty()) {
            return Optional.empty();
        }
        JobRef ref = targetRows.getFirst();
        SalaryInsights local = queryAggregate(ref.currency(), ref.location());
        if (local.sampleSize() >= 2) {
            return Optional.of(local);
        }
        return Optional.of(queryAggregate(ref.currency(), null));
    }

    @Override
    public List<SimilarJobSummary> findSimilarJobs(UUID jobId, int limit) {
        return jdbcTemplate.query(
                """
                SELECT j.id, j.title, COALESCE(ep.company_name, 'Employer') AS company_name,
                       j.location, j.employment_type, j.work_mode,
                       j.salary_min, j.salary_max, j.salary_currency
                FROM jobs j
                JOIN users u ON u.id = j.employer_id
                LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id
                JOIN jobs target ON target.id = ?
                WHERE j.id <> target.id
                  AND j.status = 'ACTIVE'
                  AND u.banned = false
                ORDER BY
                  (CASE WHEN j.employment_type IS NOT NULL AND j.employment_type = target.employment_type THEN 2 ELSE 0 END)
                  + (CASE WHEN j.work_mode IS NOT NULL AND j.work_mode = target.work_mode THEN 2 ELSE 0 END)
                  + (CASE WHEN j.location IS NOT NULL AND target.location IS NOT NULL AND lower(j.location) = lower(target.location) THEN 3 ELSE 0 END) DESC,
                  j.created_at DESC
                LIMIT ?
                """,
                (rs, rowNum) -> new SimilarJobSummary(
                        rs.getObject("id", UUID.class),
                        rs.getString("title"),
                        rs.getString("company_name"),
                        rs.getString("location"),
                        rs.getString("employment_type"),
                        rs.getString("work_mode"),
                        (Integer) rs.getObject("salary_min"),
                        (Integer) rs.getObject("salary_max"),
                        rs.getString("salary_currency")),
                jobId, limit);
    }

    private SalaryInsights queryAggregate(String currency, String location) {
        String sql = """
                SELECT COUNT(*) AS cnt,
                       MIN(COALESCE(j.salary_min, j.salary_max)) AS min_sal,
                       CAST(ROUND(AVG((COALESCE(j.salary_min, j.salary_max) + COALESCE(j.salary_max, j.salary_min)) / 2.0)) AS INTEGER) AS avg_sal,
                       MAX(COALESCE(j.salary_max, j.salary_min)) AS max_sal
                FROM jobs j
                JOIN users u ON u.id = j.employer_id
                WHERE j.status = 'ACTIVE'
                  AND u.banned = false
                  AND COALESCE(j.salary_currency, 'THB') = ?
                  AND (j.salary_min IS NOT NULL OR j.salary_max IS NOT NULL)
                """ + (location != null && !location.isBlank() ? " AND lower(j.location) = lower(?)" : "");
        Object[] args = (location != null && !location.isBlank())
                ? new Object[] {currency, location}
                : new Object[] {currency};
        return jdbcTemplate.queryForObject(
                sql,
                (rs, rowNum) -> new SalaryInsights(
                        currency,
                        rs.getLong("cnt"),
                        (Integer) rs.getObject("min_sal"),
                        (Integer) rs.getObject("avg_sal"),
                        (Integer) rs.getObject("max_sal"),
                        location != null && !location.isBlank() ? location : "ALL"),
                args);
    }

    private record JobRef(String location, String currency) {}
}
