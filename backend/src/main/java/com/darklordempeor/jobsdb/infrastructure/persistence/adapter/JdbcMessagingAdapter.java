package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.MessagingModels.*;
import com.darklordempeor.jobsdb.application.model.MessagingModels.Thread;
import com.darklordempeor.jobsdb.application.model.HiringModels.Page;
import com.darklordempeor.jobsdb.application.port.MessagingPort;
import com.darklordempeor.jobsdb.domain.model.*;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import com.darklordempeor.jobsdb.domain.service.MessageRules;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcMessagingAdapter implements MessagingPort {
    private static final String CONTEXT="""
        select a.id,a.job_id,a.job_seeker_id,j.employer_id,a.status,
          (not candidate.banned and candidate.role='ROLE_JOB_SEEKER') candidate_active,
          (not employer.banned and employer.role='ROLE_EMPLOYER') employer_active
        from applications a join jobs j on j.id=a.job_id
          join users candidate on candidate.id=a.job_seeker_id join users employer on employer.id=j.employer_id
        where a.id=?
        """;
    private static final String THREAD_SELECT="""
        select a.id,a.job_id,a.status,j.title,coalesce(ep.company_name,'') company_name,
          coalesce(nullif(snap.profile->>'fullName',''),'Candidate') candidate_name,
          (not candidate.banned and candidate.role='ROLE_JOB_SEEKER') candidate_active,
          (not employer.banned and employer.role='ROLE_EMPLOYER') employer_active,
          coalesce(r.through_sequence,0) through_sequence,
          (select count(*) from application_messages m where m.application_id=a.id and m.sender_id<>? and m.sequence>coalesce(r.through_sequence,0)) unread_count,
          (select max(m.created_at) from application_messages m where m.application_id=a.id) last_message_at
        from applications a join jobs j on j.id=a.job_id
          join users candidate on candidate.id=a.job_seeker_id join users employer on employer.id=j.employer_id
          left join employer_profiles ep on ep.user_id=j.employer_id left join application_snapshots snap on snap.application_id=a.id
          left join application_message_reads r on r.application_id=a.id and r.user_id=?
        """;
    private final JdbcTemplate jdbc;
    public JdbcMessagingAdapter(JdbcTemplate jdbc) {this.jdbc=jdbc;}
    public Context context(UUID application,boolean lock) {
        return jdbc.query(CONTEXT+(lock?" for update of a":""),(rs,n)->new Context(application,rs.getObject("job_id",UUID.class),rs.getObject("job_seeker_id",UUID.class),rs.getObject("employer_id",UUID.class),ApplicationStatus.valueOf(rs.getString("status")),rs.getBoolean("candidate_active"),rs.getBoolean("employer_active")),application)
            .stream().findFirst().orElseThrow(()->new ResourceNotFoundException("Conversation is unavailable"));
    }
    private String owner(boolean employer) {return employer?"j.employer_id=?":"a.job_seeker_id=?";}
    public Inbox inbox(UUID user,boolean employer,int page,int size) {
        String where=" where "+owner(employer)+" and exists(select 1 from application_messages m where m.application_id=a.id)";
        long total=jdbc.queryForObject("select count(*) from applications a join jobs j on j.id=a.job_id"+where,Long.class,user);
        var rows=jdbc.query(THREAD_SELECT+where+" order by last_message_at desc,a.id limit ? offset ?",this::thread,user,user,user,size,(long)page*size);
        long unread=jdbc.queryForObject("select count(*) from application_messages m join applications a on a.id=m.application_id join jobs j on j.id=a.job_id left join application_message_reads r on r.application_id=a.id and r.user_id=? where "+owner(employer)+" and m.sender_id<>? and m.sequence>coalesce(r.through_sequence,0)",Long.class,user,user,user);
        return new Inbox(Page.of(rows,total,page,size),unread);
    }
    public Conversation conversation(UUID user,boolean employer,UUID application,int page,int size) {
        var view=jdbc.query(THREAD_SELECT+" where "+owner(employer)+" and a.id=?",this::thread,user,user,user,application).stream().findFirst().orElseThrow(()->new ResourceNotFoundException("Conversation is unavailable"));
        String from=" from application_messages m join applications a on a.id=m.application_id join jobs j on j.id=a.job_id where "+owner(employer)+" and a.id=?";
        long total=jdbc.queryForObject("select count(*)"+from,Long.class,user,application);
        var rows=jdbc.query("select m.*"+from+" order by m.sequence desc limit ? offset ?",this::message,user,application,size,(long)page*size);
        return new Conversation(view,Page.of(rows,total,page,size));
    }
    public Optional<ApplicationMessage> existing(UUID application,UUID sender,UUID clientMessageId) {
        return jdbc.query("select * from application_messages where application_id=? and sender_id=? and client_message_id=?",this::message,application,sender,clientMessageId).stream().findFirst();
    }
    public ApplicationMessage insert(UUID application,UUID sender,ApplicationMessage.Sender role,UUID clientMessageId,String body) {
        return jdbc.queryForObject("insert into application_messages(id,application_id,sequence,sender_id,sender_role,client_message_id,body,created_at) values (?,?,(select coalesce(max(sequence),0)+1 from application_messages where application_id=?),?,?,?,?,clock_timestamp()) returning *",this::message,UUID.randomUUID(),application,application,sender,role.name(),clientMessageId,body);
    }
    public long latestSequence(UUID application) {return jdbc.queryForObject("select coalesce(max(sequence),0) from application_messages where application_id=?",Long.class,application);}
    public void markRead(UUID application,UUID user,long throughSequence) {
        jdbc.update("insert into application_message_reads(application_id,user_id,through_sequence) values (?,?,?) on conflict(application_id,user_id) do update set through_sequence=greatest(application_message_reads.through_sequence,excluded.through_sequence)",application,user,throughSequence);
    }
    private ApplicationMessage message(ResultSet rs,int index)throws SQLException {return new ApplicationMessage(rs.getObject("id",UUID.class),rs.getLong("sequence"),ApplicationMessage.Sender.valueOf(rs.getString("sender_role")),rs.getString("body"),rs.getTimestamp("created_at").toInstant());}
    private Thread thread(ResultSet rs,int index)throws SQLException {
        var status=ApplicationStatus.valueOf(rs.getString("status"));var last=rs.getTimestamp("last_message_at");
        return new Thread(rs.getObject("id",UUID.class),rs.getObject("job_id",UUID.class),rs.getString("title"),rs.getString("company_name"),rs.getString("candidate_name"),status,
            MessageRules.canSend(status,rs.getBoolean("candidate_active"),rs.getBoolean("employer_active")),rs.getLong("unread_count"),rs.getLong("through_sequence"),last==null?null:last.toInstant());
    }
}
