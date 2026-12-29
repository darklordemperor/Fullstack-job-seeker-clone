package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;
import com.darklordempeor.jobsdb.application.model.SavedSearchCommand;
import com.darklordempeor.jobsdb.application.model.HiringModels.Page;
import com.darklordempeor.jobsdb.application.port.SavedSearchPort;
import com.darklordempeor.jobsdb.domain.exception.*;
import com.darklordempeor.jobsdb.domain.model.*;
import java.sql.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcSavedSearchAdapter implements SavedSearchPort {
    private static final String FIELDS="id,name,query,location,salary_min,salary_max,currency,enabled,created_at,employment_type,work_mode,sort,in_app_enabled,email_enabled,email_frequency,version";
    private final JdbcTemplate jdbc;
    public JdbcSavedSearchAdapter(JdbcTemplate jdbc) { this.jdbc=jdbc; }
    public List<SavedSearch> list(UUID user) {
        return jdbc.query("select "+FIELDS+" from saved_searches where user_id=? order by created_at desc,id limit 20",(rs,n)->row(rs),user);
    }
    public SavedSearch create(UUID user, SavedSearchCommand c) {
        // Serialize per-account creation so concurrent requests cannot exceed the limit.
        jdbc.queryForObject("select id from users where id=? for update",UUID.class,user);
        if (jdbc.queryForObject("select count(*) from saved_searches where user_id=?",Long.class,user)>=20)
            throw new ConflictException("You can save up to 20 searches. Delete one before adding another.");
        return jdbc.queryForObject("insert into saved_searches(id,user_id,name,query,location,salary_min,salary_max,currency,employment_type,work_mode,sort,in_app_enabled,email_enabled,email_frequency) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?) returning "+FIELDS,
            (rs,n)->row(rs),UUID.randomUUID(),user,c.name(),c.query(),c.location(),c.salaryMin(),c.salaryMax(),c.currency(),c.employmentType()==null?null:c.employmentType().name(),c.workMode()==null?null:c.workMode().name(),c.sort().name(),c.inAppEnabled(),c.emailEnabled(),c.emailFrequency().name());
    }
    public SavedSearch update(UUID user,UUID id,SavedSearchCommand c,int expectedVersion) {
        lockOwner(user);var current=owned(user,id);
        if(current.version()!=expectedVersion)throw new ConflictException("Saved search changed; reload before editing");
        var updated=jdbc.queryForObject("update saved_searches set name=?,query=?,location=?,salary_min=?,salary_max=?,currency=?,employment_type=?,work_mode=?,sort=?,in_app_enabled=?,email_enabled=?,email_frequency=?,version=version+1 where id=? and user_id=? returning "+FIELDS,
            (rs,n)->row(rs),c.name(),c.query(),c.location(),c.salaryMin(),c.salaryMax(),c.currency(),c.employmentType()==null?null:c.employmentType().name(),c.workMode()==null?null:c.workMode().name(),c.sort().name(),c.inAppEnabled(),c.emailEnabled(),c.emailFrequency().name(),id,user);
        cancelUnsent(id);return updated;
    }
    public SavedSearch setEnabled(UUID user, UUID id, boolean enabled) {
        lockOwner(user);var current=owned(user,id);if(current.enabled()==enabled)return current;
        var updated=jdbc.queryForObject("update saved_searches set enabled=?,version=version+1 where id=? and user_id=? returning "+FIELDS,(rs,n)->row(rs),enabled,id,user);
        cancelUnsent(id);return updated;
    }
    public void delete(UUID user, UUID id) {
        lockOwner(user);
        if (jdbc.update("delete from saved_searches where id=? and user_id=?",id,user)==0)
            throw new ResourceNotFoundException("Saved search not found");
    }
    private void lockOwner(UUID user) {jdbc.queryForObject("select id from users where id=? for update",UUID.class,user);}
    private SavedSearch owned(UUID user,UUID id) {
        return jdbc.query("select "+FIELDS+" from saved_searches where id=? and user_id=? for update",(rs,n)->row(rs),id,user)
            .stream().findFirst().orElseThrow(()->new ResourceNotFoundException("Saved search not found"));
    }
    private void cancelUnsent(UUID id) {jdbc.update("update saved_search_email_matches set state='CANCELLED' where search_id=? and state in ('PENDING','QUEUED')",id);}
    public Page<Job> matches(UUID user, UUID id, int page, int size) {
        var saved=jdbc.query("select "+FIELDS+" from saved_searches where id=? and user_id=?",(rs,n)->row(rs),id,user)
            .stream().findFirst().orElseThrow(()->new ResourceNotFoundException("Saved search not found"));
        String from=" from jobs j cross join saved_searches c where c.id=? and c.user_id=? and j.status='ACTIVE' and "+JobSearchSql.MATCH;
        long total=jdbc.queryForObject("select count(*)"+from,Long.class,id,user);
        var jobs=jdbc.query("select j.*"+from+" order by "+JobSearchSql.order(saved.sort())+" limit ? offset ?",JobSearchSql::row,id,user,size,(long)page*size);
        return Page.of(jobs,total,page,size);
    }
    public boolean publishFirst(Job job) {
        if (jdbc.update("insert into job_publications(job_id) values (?) on conflict (job_id) do nothing",job.id())==0) return false;
        // Set-based delivery avoids an N+1 lookup for every saved search.
        jdbc.update("""
            insert into notifications(id,recipient_id,event_key,kind,title,message,href)
            select gen_random_uuid(),recipients.user_id,?,'JOB_MATCH','New matching job',?,?
            from (select distinct c.user_id from saved_searches c join users u on u.id=c.user_id
            cross join (select ?::text title,?::text description,?::text location,?::integer salary_min,?::integer salary_max,?::text salary_currency,?::text employment_type,?::text work_mode) j
            where c.enabled and c.in_app_enabled and not u.banned and u.role='ROLE_JOB_SEEKER' and
            """+JobSearchSql.MATCH+" ) recipients on conflict (recipient_id,event_key) do nothing",
            "job:"+job.id()+":published","A new job matches your saved searches: "+job.title()+".","/jobs/"+job.id(),
            job.title(),job.description(),job.location(),job.salaryMin(),job.salaryMax(),job.salaryCurrency(),job.employmentType()==null?null:job.employmentType().name(),job.workMode()==null?null:job.workMode().name());
        jdbc.update("""
            insert into saved_search_email_matches(search_id,recipient_id,job_id,search_version,due_at,expires_at)
            select c.id,c.user_id,?,c.version,
              case c.email_frequency
                when 'DAILY' then (date_trunc('day',now() at time zone 'UTC')+interval '1 day') at time zone 'UTC'
                when 'WEEKLY' then (date_trunc('week',now() at time zone 'UTC')+interval '1 week') at time zone 'UTC'
                else now() end,now()+interval '30 days'
            from saved_searches c join users u on u.id=c.user_id
            cross join (select ?::text title,?::text description,?::text location,?::integer salary_min,?::integer salary_max,?::text salary_currency,?::text employment_type,?::text work_mode) j
            where c.enabled and c.email_enabled and u.email_verified_at is not null and not u.banned and u.role='ROLE_JOB_SEEKER' and
            """+JobSearchSql.MATCH+" on conflict(search_id,job_id) do nothing",
            job.id(),job.title(),job.description(),job.location(),job.salaryMin(),job.salaryMax(),job.salaryCurrency(),job.employmentType()==null?null:job.employmentType().name(),job.workMode()==null?null:job.workMode().name());
        return true;
    }
    private SavedSearch row(ResultSet rs) throws SQLException {
        return new SavedSearch(rs.getObject("id",UUID.class),rs.getString("name"),rs.getString("query"),rs.getString("location"),
            rs.getObject("salary_min",Integer.class),rs.getObject("salary_max",Integer.class),rs.getString("currency"),rs.getBoolean("enabled"),rs.getTimestamp("created_at").toInstant(),
            rs.getString("employment_type")==null?null:EmploymentType.valueOf(rs.getString("employment_type")),
            rs.getString("work_mode")==null?null:WorkMode.valueOf(rs.getString("work_mode")),JobSort.valueOf(rs.getString("sort")),
            rs.getBoolean("in_app_enabled"),rs.getBoolean("email_enabled"),EmailFrequency.valueOf(rs.getString("email_frequency")),rs.getInt("version"));
    }
}
