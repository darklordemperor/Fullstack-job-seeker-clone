package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.JobTemplateModels.JobTemplateView;
import com.darklordempeor.jobsdb.application.port.JobTemplatePort;
import java.sql.Timestamp;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcJobTemplateAdapter implements JobTemplatePort {
    private final JdbcTemplate jdbc;

    public JdbcJobTemplateAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<JobTemplateView> listByEmployer(UUID employerId) {
        return jdbc.query(
                """
                select id, employer_id, name, title, description, location,
                       salary_min, salary_max, salary_currency, employment_type, work_mode, created_at
                from job_templates
                where employer_id = ?
                order by created_at desc
                """,
                (rs, rowNum) -> new JobTemplateView(
                        rs.getObject("id", UUID.class),
                        rs.getObject("employer_id", UUID.class),
                        rs.getString("name"),
                        rs.getString("title"),
                        rs.getString("description"),
                        rs.getString("location"),
                        rs.getBigDecimal("salary_min"),
                        rs.getBigDecimal("salary_max"),
                        rs.getString("salary_currency"),
                        rs.getString("employment_type"),
                        rs.getString("work_mode"),
                        rs.getTimestamp("created_at").toInstant()),
                employerId);
    }

    @Override
    public long countByEmployer(UUID employerId) {
        Long count = jdbc.queryForObject("select count(*) from job_templates where employer_id = ?", Long.class, employerId);
        return count == null ? 0L : count;
    }

    @Override
    public JobTemplateView save(JobTemplateView t) {
        jdbc.update(
                """
                insert into job_templates (
                    id, employer_id, name, title, description, location,
                    salary_min, salary_max, salary_currency, employment_type, work_mode, created_at
                ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                t.id(), t.employerId(), t.name(), t.title(), t.description(), t.location(),
                t.salaryMin(), t.salaryMax(), t.salaryCurrency(), t.employmentType(), t.workMode(),
                Timestamp.from(t.createdAt()));
        return t;
    }

    @Override
    public boolean deleteByEmployer(UUID employerId, UUID templateId) {
        return jdbc.update("delete from job_templates where id = ? and employer_id = ?", templateId, employerId) > 0;
    }
}
