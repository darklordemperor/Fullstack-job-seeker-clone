package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.port.JobAlertEmailPort;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@Transactional
public class JdbcJobAlertEmailAdapter implements JobAlertEmailPort {
    private final JdbcTemplate jdbc;
    private final String origin;
    private static final String ELIGIBLE="""
        c.id=m.search_id and c.user_id=m.recipient_id and c.version=m.search_version
        and c.enabled and c.email_enabled and not u.banned and u.role='ROLE_JOB_SEEKER'
        and u.email_verified_at is not null and j.status='ACTIVE' and m.expires_at>now()
        """+" and "+JobSearchSql.MATCH;
    public JdbcJobAlertEmailAdapter(JdbcTemplate jdbc,@Value("${account.public-url}") String origin) {
        this.jdbc=jdbc;this.origin=origin.replaceAll("/+$","");
    }
    public void queueDue(int maximumRecipients) {
        // Invalidate opted-out, edited, closed, banned, expired and already-claimed sources.
        jdbc.update("""
            update saved_search_email_matches m set state='CANCELLED' where m.state='PENDING' and
              (not exists(select 1 from saved_searches c join users u on u.id=c.user_id
                join jobs j on j.id=m.job_id where
            """+ELIGIBLE+"""
              ) or exists(select 1 from job_alert_email_claims q where q.recipient_id=m.recipient_id and q.job_id=m.job_id))
            """);
        var recipients=jdbc.queryForList("select recipient_id from saved_search_email_matches where state='PENDING' and due_at<=now() group by recipient_id order by min(due_at),recipient_id limit ?",UUID.class,Math.max(1,Math.min(20,maximumRecipients)));
        for(var recipient:recipients) {
            // Preferences take this same user lock; another worker skips this recipient.
            if(jdbc.queryForList("select id from users where id=? for update skip locked",UUID.class,recipient).isEmpty())continue;
            var jobs=jdbc.queryForList("""
                select m.job_id from saved_search_email_matches m join saved_searches c on c.id=m.search_id
                join users u on u.id=m.recipient_id join jobs j on j.id=m.job_id
                where m.recipient_id=? and m.state='PENDING' and m.due_at<=now() and
                """+ELIGIBLE+"""
                and not exists(select 1 from job_alert_email_claims q where q.recipient_id=m.recipient_id and q.job_id=m.job_id)
                group by m.job_id order by min(m.due_at),m.job_id limit 50
                """,UUID.class,recipient);
            if(jobs.isEmpty())continue;
            UUID outbox=UUID.randomUUID();
            String address=jdbc.queryForObject("select email from users where id=?",String.class,recipient);
            jdbc.update("insert into email_outbox(id,user_id,purpose,recipient,subject,body,expires_at) values (?,?,'JOB_ALERT',?,'JobsDB saved-search job alerts','',now()+interval '7 days')",outbox,recipient,address);
            var batch=new ArrayList<Object[]>();for(var job:jobs)batch.add(new Object[]{recipient,job,outbox});
            jdbc.batchUpdate("insert into job_alert_email_claims(recipient_id,job_id,outbox_id) values (?,?,?) on conflict(recipient_id,job_id) do nothing",batch);
            jdbc.update("""
                update saved_search_email_matches m set state='QUEUED' from job_alert_email_claims q
                where q.outbox_id=? and m.recipient_id=q.recipient_id and m.job_id=q.job_id and m.state='PENDING' and m.due_at<=now()
                """,outbox);
        }
    }
    public String renderQueued(UUID outboxId) {
        // Rebuild before every SMTP lease/retry so opt-outs never retain stale digest content.
        var jobs=jdbc.query("""
            select j.id,j.title from job_alert_email_claims q join email_outbox e on e.id=q.outbox_id
            join users u on u.id=q.recipient_id join jobs j on j.id=q.job_id
            where q.outbox_id=? and e.user_id=q.recipient_id and e.recipient=u.email and not u.banned
              and u.email_verified_at is not null and exists(
                select 1 from saved_search_email_matches m join saved_searches c on c.id=m.search_id
                where m.recipient_id=q.recipient_id and m.job_id=q.job_id and m.state='QUEUED' and
            """+ELIGIBLE+" ) order by q.created_at,j.id limit 50",(rs,n)->rs.getString("title").replaceAll("[\\r\\n]+"," ")+"\n"+origin+"/jobs/"+rs.getObject("id",UUID.class),outboxId);
        if(jobs.isEmpty())return null;
        return "New jobs matching your saved searches / งานใหม่ที่ตรงกับการค้นหาของคุณ\n\n"+String.join("\n\n",jobs)
            +"\n\nManage or stop email alerts / จัดการหรือหยุดอีเมลแจ้งเตือน:\n"+origin+"/job-seeker/saved-searches";
    }
}
