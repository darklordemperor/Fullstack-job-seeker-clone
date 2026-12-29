package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.AccountModels.*;
import com.darklordempeor.jobsdb.application.port.AccountSecurityPort;
import com.darklordempeor.jobsdb.domain.model.User;
import com.darklordempeor.jobsdb.domain.model.UserRole;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.time.Instant;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@Transactional
public class JdbcAccountSecurityAdapter implements AccountSecurityPort {
    private final JdbcTemplate jdbc;
    public JdbcAccountSecurityAdapter(JdbcTemplate jdbc) { this.jdbc = jdbc; }
    public User lockUser(UUID id) {
        return jdbc.query("select * from users where id=? for no key update", (rs, n) ->
            new User(id, rs.getString("email"), rs.getString("password_hash"), UserRole.valueOf(rs.getString("role")), rs.getBoolean("banned"), rs.getTimestamp("created_at").toInstant()), id)
            .stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Account unavailable"));
    }
    public long sessionVersion(UUID id) {
        return jdbc.queryForObject("select session_version from users where id=?", Long.class, id);
    }
    public Status status(UUID id) {
        return jdbc.queryForObject("""
            select u.email, u.email_verified_at is not null as verified,
              (select state from email_outbox e where e.user_id=u.id and e.purpose='VERIFY_EMAIL' order by e.created_at desc,e.id limit 1) as delivery
            from users u where u.id=?
            """, (rs,n) -> new Status(rs.getString("email"), rs.getBoolean("verified"), rs.getString("delivery")), id);
    }
    public boolean issue(UUID id, Purpose purpose, String hash, Instant expiry, String subject, String body) {
        User user = lockUser(id);
        if (user.banned()) return false;
        if (purpose == Purpose.VERIFY_EMAIL && status(id).verified()) return false;
        if (Boolean.TRUE.equals(jdbc.queryForObject("select exists(select 1 from account_actions where user_id=? and purpose=? and created_at > now()-interval '1 minute')", Boolean.class, id, purpose.name()))) return false;
        jdbc.update("update account_actions set consumed_at=now() where user_id=? and purpose=? and consumed_at is null", id, purpose.name());
        jdbc.update("update email_outbox set state='FAILED',body=null,lease_id=null,lease_until=null where user_id=? and purpose=? and state='QUEUED'", id, purpose.name());
        jdbc.update("insert into account_actions(token_hash,user_id,purpose,expires_at) values(?,?,?,?)", hash,id,purpose.name(),java.sql.Timestamp.from(expiry));
        jdbc.update("insert into email_outbox(user_id,purpose,recipient,subject,body,expires_at) values(?,?,?,?,?,?)",id,purpose.name(),user.email(),subject,body,java.sql.Timestamp.from(expiry));
        return true;
    }
    public Action consume(String hash, Purpose purpose) {
        UUID owner = jdbc.query("select user_id from account_actions where token_hash=? and purpose=?",(rs,n)->rs.getObject(1,UUID.class),hash,purpose.name())
            .stream().findFirst().orElseThrow(() -> new DomainException("Invalid or expired link"));
        lockUser(owner);
        return jdbc.query("update account_actions set consumed_at=now() where token_hash=? and purpose=? and consumed_at is null and expires_at>now() returning user_id,purpose,expires_at",(rs,n)->
            new Action(rs.getObject(1,UUID.class),Purpose.valueOf(rs.getString(2)),rs.getTimestamp(3).toInstant()),hash,purpose.name())
            .stream().findFirst().orElseThrow(() -> new DomainException("Invalid or expired link"));
    }
    public void verifyEmail(UUID id) { jdbc.update("update users set email_verified_at=coalesce(email_verified_at,now()) where id=?",id); }
    public void revokeSessions(UUID id) {
        jdbc.update("update users set session_version=session_version+1 where id=?",id);
        jdbc.update("update refresh_tokens set revoked_at=now() where user_id=? and revoked_at is null",id);
        jdbc.update("update account_actions set consumed_at=now() where user_id=? and purpose='RESET_PASSWORD' and consumed_at is null",id);
    }
}
