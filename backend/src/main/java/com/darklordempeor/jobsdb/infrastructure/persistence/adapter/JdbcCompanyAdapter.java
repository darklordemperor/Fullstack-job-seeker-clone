package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.HiringModels.*;
import com.darklordempeor.jobsdb.application.port.CompanyPort;
import com.darklordempeor.jobsdb.application.model.CompanyModels.*;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import com.darklordempeor.jobsdb.domain.model.Job;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

@Repository
@Transactional
public class JdbcCompanyAdapter implements CompanyPort {
    private static final String VISIBLE="""
        u.role='ROLE_EMPLOYER' and not u.banned and coalesce(ep.company_name,'')<>''
        and exists(select 1 from jobs published join job_publications p on p.job_id=published.id where published.employer_id=u.id)
        """;
    private static final String ACTIVE_COUNT="(select count(*) from jobs active where active.employer_id=u.id and active.status='ACTIVE')";
    private final JdbcTemplate jdbc;
    public JdbcCompanyAdapter(JdbcTemplate jdbc) { this.jdbc = jdbc; }
    public Company company(UUID userId) {
        return jdbc.query("select * from employer_profiles where user_id = ?", (rs, n) ->
            new Company(userId, rs.getString("company_name"), rs.getString("website"), rs.getString("description"), rs.getString("location")), userId)
            .stream().findFirst().orElse(new Company(userId, "", "", "", ""));
    }
    public Company saveCompany(Company value) {
        jdbc.update("""
            insert into employer_profiles(user_id, company_name, website, description, location) values (?, ?, ?, ?, ?)
            on conflict(user_id) do update set company_name=excluded.company_name, website=excluded.website,
            description=excluded.description, location=excluded.location, updated_at=now()
            """, value.userId(), value.companyName(), value.website(), value.description(), value.location());
        return company(value.userId());
    }
    public Page<Card> directory(String query,int page,int size) {
        String from=" from users u join employer_profiles ep on ep.user_id=u.id where "+VISIBLE+
            " and (?='' or position(lower(?) in lower(ep.company_name))>0 or position(lower(?) in lower(coalesce(ep.location,'')))>0)";
        long total=jdbc.queryForObject("select count(*)"+from,Long.class,query,query,query);
        var rows=jdbc.query("select u.id,ep.company_name,ep.location,"+ACTIVE_COUNT+" active_jobs"+from+" order by lower(ep.company_name),u.id limit ? offset ?",
            (rs,n)->new Card(rs.getObject("id",UUID.class),rs.getString("company_name"),rs.getString("location"),rs.getLong("active_jobs")),query,query,query,size,(long)page*size);
        return Page.of(rows,total,page,size);
    }
    public PublicProfile publicProfile(UUID id) {
        return jdbc.query("select u.id,ep.company_name,ep.website,ep.description,ep.location,"+ACTIVE_COUNT+" active_jobs from users u join employer_profiles ep on ep.user_id=u.id where u.id=? and "+VISIBLE,
            (rs,n)->new PublicProfile(id,rs.getString("company_name"),rs.getString("website"),rs.getString("description"),rs.getString("location"),rs.getLong("active_jobs")),id)
            .stream().findFirst().orElseThrow(()->new ResourceNotFoundException("Company is unavailable"));
    }
    public Page<Job> publicJobs(UUID id,int page,int size) {
        long total=jdbc.queryForObject("select count(*) from jobs where employer_id=? and status='ACTIVE'",Long.class,id);
        return Page.of(jdbc.query("select j.* from jobs j where j.employer_id=? and j.status='ACTIVE' order by j.created_at desc,j.id limit ? offset ?",JobSearchSql::row,id,size,(long)page*size),total,page,size);
    }
    public FollowState followState(UUID user,UUID id) {
        return jdbc.query("select alerts_enabled from company_follows where candidate_id=? and company_id=?",(rs,n)->new FollowState(true,rs.getBoolean(1)),user,id)
            .stream().findFirst().orElse(new FollowState(false,false));
    }
    public FollowState follow(UUID user,UUID id,boolean alerts) {
        lockCandidate(user);
        jdbc.update("insert into company_follows(candidate_id,company_id,alerts_enabled) values (?,?,?) on conflict(candidate_id,company_id) do update set alerts_enabled=excluded.alerts_enabled",user,id,alerts);
        return followState(user,id);
    }
    public void unfollow(UUID user,UUID id) {lockCandidate(user);jdbc.update("delete from company_follows where candidate_id=? and company_id=?",user,id);}
    private void lockCandidate(UUID user) {jdbc.queryForObject("select id from users where id=? for update",UUID.class,user);}
    public Page<Followed> following(UUID user,int page,int size) {
        long total=jdbc.queryForObject("select count(*) from company_follows where candidate_id=?",Long.class,user);
        var rows=jdbc.query("select f.company_id,case when "+VISIBLE+" then ep.company_name else '' end company_name,case when "+VISIBLE+
            " then ep.location else '' end location,case when "+VISIBLE+" then "+ACTIVE_COUNT+" else 0 end active_jobs,("+VISIBLE+
            ") available,f.alerts_enabled from company_follows f join users u on u.id=f.company_id left join employer_profiles ep on ep.user_id=u.id where f.candidate_id=? order by f.created_at desc,f.company_id limit ? offset ?",
            (rs,n)->new Followed(rs.getObject("company_id",UUID.class),rs.getString("company_name"),rs.getString("location"),rs.getLong("active_jobs"),rs.getBoolean("available"),rs.getBoolean("alerts_enabled")),user,size,(long)page*size);
        return Page.of(rows,total,page,size);
    }
    public void publishFollowedJob(Job job) {
        // Same event key as saved-search alerts: one in-app update per recipient/job.
        jdbc.update("""
            insert into notifications(id,recipient_id,event_key,kind,title,message,href)
            select gen_random_uuid(),f.candidate_id,?,'COMPANY_JOB','New job from a followed company',ep.company_name||' published: '||?||'.',?
            from company_follows f join users candidate on candidate.id=f.candidate_id
            join users owner on owner.id=f.company_id join employer_profiles ep on ep.user_id=owner.id
            where f.company_id=? and f.alerts_enabled and not candidate.banned and candidate.role='ROLE_JOB_SEEKER'
              and not owner.banned and owner.role='ROLE_EMPLOYER' and ep.company_name<>''
            on conflict(recipient_id,event_key) do nothing
            ""","job:"+job.id()+":published",job.title(),"/jobs/"+job.id(),job.employerId());
    }
}
