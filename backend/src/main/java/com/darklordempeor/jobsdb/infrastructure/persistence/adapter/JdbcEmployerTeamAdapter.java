package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.port.EmployerTeamPort;
import com.darklordempeor.jobsdb.domain.model.EmployerTeamMember;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcEmployerTeamAdapter implements EmployerTeamPort {
    private final JdbcTemplate jdbc;

    public JdbcEmployerTeamAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<EmployerTeamMember> listMembers(UUID ownerEmployerId) {
        return jdbc.query(
                "select * from employer_team_members where owner_employer_id = ? order by invited_at desc, id desc",
                (rs, rowNum) -> mapRow(rs),
                ownerEmployerId);
    }

    @Override
    public List<EmployerTeamMember> listPendingInvitationsForEmail(String email) {
        return jdbc.query(
                "select * from employer_team_members where lower(invited_email) = lower(?) and status = 'INVITED' order by invited_at desc, id desc",
                (rs, rowNum) -> mapRow(rs),
                email);
    }

    @Override
    public List<EmployerTeamMember> listActiveWorkspacesForUser(UUID memberUserId) {
        return jdbc.query(
                "select * from employer_team_members where member_user_id = ? and status = 'ACTIVE' order by accepted_at desc, id desc",
                (rs, rowNum) -> mapRow(rs),
                memberUserId);
    }

    @Override
    public Optional<EmployerTeamMember> findById(UUID memberId) {
        return jdbc.query("select * from employer_team_members where id = ?", (rs, rowNum) -> mapRow(rs), memberId)
                .stream().findFirst();
    }

    @Override
    public Optional<EmployerTeamMember> findByOwnerAndEmail(UUID ownerEmployerId, String email) {
        return jdbc.query(
                "select * from employer_team_members where owner_employer_id = ? and lower(invited_email) = lower(?)",
                (rs, rowNum) -> mapRow(rs),
                ownerEmployerId, email).stream().findFirst();
    }

    @Override
    public long countNonRevoked(UUID ownerEmployerId) {
        Long count = jdbc.queryForObject(
                "select count(*) from employer_team_members where owner_employer_id = ? and status <> 'REVOKED'",
                Long.class,
                ownerEmployerId);
        return count == null ? 0L : count;
    }

    @Override
    public EmployerTeamMember save(EmployerTeamMember member) {
        jdbc.update(
                """
                insert into employer_team_members (id, owner_employer_id, member_user_id, invited_email, role, status, invited_at, accepted_at)
                values (?, ?, ?, ?, ?, ?, ?, ?)
                on conflict (owner_employer_id, invited_email)
                do update set role = excluded.role, status = excluded.status, invited_at = excluded.invited_at, member_user_id = null, accepted_at = null
                """,
                member.id(),
                member.ownerEmployerId(),
                member.memberUserId(),
                member.invitedEmail(),
                member.role().name(),
                member.status().name(),
                Timestamp.from(member.invitedAt()),
                member.acceptedAt() == null ? null : Timestamp.from(member.acceptedAt()));
        return findByOwnerAndEmail(member.ownerEmployerId(), member.invitedEmail()).orElse(member);
    }

    @Override
    public EmployerTeamMember updateRole(UUID memberId, EmployerTeamMember.Role role) {
        jdbc.update("update employer_team_members set role = ? where id = ?", role.name(), memberId);
        return findById(memberId).orElseThrow();
    }

    @Override
    public EmployerTeamMember updateStatus(UUID memberId, EmployerTeamMember.Status status, UUID memberUserId, Instant acceptedAt) {
        jdbc.update(
                "update employer_team_members set status = ?, member_user_id = ?, accepted_at = ? where id = ?",
                status.name(),
                memberUserId,
                acceptedAt == null ? null : Timestamp.from(acceptedAt),
                memberId);
        return findById(memberId).orElseThrow();
    }

    @Override
    public boolean hasWorkspaceAccess(UUID actorUserId, UUID ownerEmployerId, Set<EmployerTeamMember.Role> allowedRoles) {
        if (actorUserId.equals(ownerEmployerId)) {
            return true;
        }
        return jdbc.query(
                "select role from employer_team_members where owner_employer_id = ? and member_user_id = ? and status = 'ACTIVE'",
                (rs, rowNum) -> EmployerTeamMember.Role.valueOf(rs.getString("role")),
                ownerEmployerId, actorUserId).stream().anyMatch(allowedRoles::contains);
    }

    private EmployerTeamMember mapRow(ResultSet rs) throws SQLException {
        Timestamp accepted = rs.getTimestamp("accepted_at");
        return new EmployerTeamMember(
                rs.getObject("id", UUID.class),
                rs.getObject("owner_employer_id", UUID.class),
                rs.getObject("member_user_id", UUID.class),
                rs.getString("invited_email"),
                EmployerTeamMember.Role.valueOf(rs.getString("role")),
                EmployerTeamMember.Status.valueOf(rs.getString("status")),
                rs.getTimestamp("invited_at").toInstant(),
                accepted == null ? null : accepted.toInstant());
    }
}
