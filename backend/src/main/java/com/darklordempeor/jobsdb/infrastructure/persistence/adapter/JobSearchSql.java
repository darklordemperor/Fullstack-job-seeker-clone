package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.domain.model.*;
import java.sql.ResultSet;
import java.sql.SQLException;

/** Both public and saved results and first-publication delivery use these literal rules. */
final class JobSearchSql {
    private JobSearchSql() {}
    static final String MATCH = """
        (c.query='' or position(lower(c.query) in lower(j.title))>0 or position(lower(c.query) in lower(j.description))>0)
        and (c.location='' or position(lower(c.location) in lower(coalesce(j.location,'')))>0)
        and (c.salary_min is null or j.salary_max>=c.salary_min)
        and (c.salary_max is null or j.salary_min<=c.salary_max)
        and (c.currency='' or upper(j.salary_currency)=c.currency)
        and (c.employment_type is null or c.employment_type=j.employment_type)
        and (c.work_mode is null or c.work_mode=j.work_mode)
        """;
    static final String CRITERIA = """
        cross join (select ?::text query,?::text location,?::integer salary_min,?::integer salary_max,
            ?::text currency,?::text employment_type,?::text work_mode) c
        """;
    static Object[] values(JobCriteria criteria) {
        return new Object[]{criteria.query(),criteria.location(),criteria.salaryMin(),criteria.salaryMax(),criteria.currency(),
            criteria.employmentType()==null?null:criteria.employmentType().name(),criteria.workMode()==null?null:criteria.workMode().name()};
    }
    static String order(JobSort sort) {
        return switch(sort) {
            case NEWEST -> "j.created_at desc,j.id";
            case OLDEST -> "j.created_at,j.id";
            case SALARY_HIGH -> "j.salary_min desc nulls last,j.created_at desc,j.id";
            case SALARY_LOW -> "j.salary_min nulls last,j.created_at desc,j.id";
        };
    }
    static Job row(ResultSet rs,int ignored) throws SQLException {
        String type=rs.getString("employment_type"),mode=rs.getString("work_mode");
        return new Job(rs.getObject("id",java.util.UUID.class),rs.getObject("employer_id",java.util.UUID.class),rs.getString("title"),rs.getString("description"),
            rs.getString("location"),rs.getObject("salary_min",Integer.class),rs.getObject("salary_max",Integer.class),rs.getString("salary_currency"),
            JobStatus.valueOf(rs.getString("status")),rs.getTimestamp("created_at").toInstant(),
            type==null?null:EmploymentType.valueOf(type),mode==null?null:WorkMode.valueOf(mode));
    }
}
