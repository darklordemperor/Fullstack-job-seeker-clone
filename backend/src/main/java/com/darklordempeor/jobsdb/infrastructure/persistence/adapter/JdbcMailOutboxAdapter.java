package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.AccountModels.Mail;
import com.darklordempeor.jobsdb.application.port.MailOutboxPort;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@Transactional
public class JdbcMailOutboxAdapter implements MailOutboxPort {
    private final JdbcTemplate jdbc;
    private final com.darklordempeor.jobsdb.application.port.JobAlertEmailPort jobAlerts;
    public JdbcMailOutboxAdapter(JdbcTemplate jdbc,com.darklordempeor.jobsdb.application.port.JobAlertEmailPort jobAlerts) { this.jdbc = jdbc;this.jobAlerts=jobAlerts; }
    public void expire() {
        jdbc.update("update email_outbox set state='FAILED',body=null,lease_id=null,lease_until=null where state in ('QUEUED','SENDING') and (expires_at<=now() or (attempts>=5 and lease_until<=now()))");
    }
    public List<Mail> claim(int limit) {
        expire();
        jobAlerts.queueDue(20);
        jdbc.update("update email_outbox set state='QUEUED',lease_id=null,lease_until=null where state='SENDING' and lease_until<=now()");
        var claimed=jdbc.query("""
            with ready as (
              select id from email_outbox where state='QUEUED' and next_attempt_at<=now() and expires_at>now()
              order by next_attempt_at,created_at,id limit ? for update skip locked
            ) update email_outbox e set state='SENDING',attempts=attempts+1,lease_id=gen_random_uuid(),lease_until=now()+interval '60 seconds'
              from ready where e.id=ready.id
              returning e.id,e.lease_id,e.recipient,e.subject,e.body,e.attempts,e.purpose
            """, (rs,n)->new Mail(rs.getObject(1,UUID.class),rs.getObject(2,UUID.class),rs.getString(3),rs.getString(4),rs.getString(5),rs.getInt(6),rs.getString(7)), Math.max(1,Math.min(20,limit)));
        var ready=new java.util.ArrayList<Mail>();
        for(var mail:claimed){
            if(!"JOB_ALERT".equals(mail.purpose())){ready.add(mail);continue;}
            String body=jobAlerts.renderQueued(mail.id());
            if(body==null){jdbc.update("update email_outbox set state='FAILED',body=null,lease_id=null,lease_until=null where id=? and lease_id=?",mail.id(),mail.leaseId());continue;}
            jdbc.update("update email_outbox set body=? where id=? and lease_id=?",body,mail.id(),mail.leaseId());
            ready.add(new Mail(mail.id(),mail.leaseId(),mail.recipient(),mail.subject(),body,mail.attempts(),mail.purpose()));
        }
        return ready;
    }
    public void delivered(UUID id, UUID lease) {
        jdbc.update("update email_outbox set state='SENT',sent_at=now(),body=null,lease_id=null,lease_until=null where id=? and lease_id=? and state='SENDING'",id,lease);
    }
    public void failed(UUID id, UUID lease) {
        jdbc.update("""
            update email_outbox set state=case when attempts>=5 then 'FAILED' else 'QUEUED' end,
              body=case when attempts>=5 then null else body end,
              next_attempt_at=now()+make_interval(secs=>least(3600,30*power(2,attempts))::int),lease_id=null,lease_until=null
            where id=? and lease_id=? and state='SENDING'
            """,id,lease);
    }
}
