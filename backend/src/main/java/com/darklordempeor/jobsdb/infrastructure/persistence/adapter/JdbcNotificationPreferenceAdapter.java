package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.NotificationPreferenceModels.NotificationPreferencesView;
import com.darklordempeor.jobsdb.application.port.NotificationPreferencePort;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcNotificationPreferenceAdapter implements NotificationPreferencePort {
    private final JdbcTemplate jdbc;

    public JdbcNotificationPreferenceAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<NotificationPreferencesView> findByUserId(UUID userId) {
        return jdbc.query(
                """
                select application_status, interview, offer, message, job_match, updated_at
                from notification_preferences
                where user_id = ?
                """,
                (rs, rowNum) -> new NotificationPreferencesView(
                        rs.getBoolean("application_status"),
                        rs.getBoolean("interview"),
                        rs.getBoolean("offer"),
                        rs.getBoolean("message"),
                        rs.getBoolean("job_match"),
                        rs.getTimestamp("updated_at").toInstant()),
                userId).stream().findFirst();
    }

    @Override
    public NotificationPreferencesView upsert(
            UUID userId,
            boolean applicationStatus,
            boolean interview,
            boolean offer,
            boolean message,
            boolean jobMatch,
            Instant now) {
        jdbc.update(
                """
                insert into notification_preferences (user_id, application_status, interview, offer, message, job_match, updated_at)
                values (?, ?, ?, ?, ?, ?, ?)
                on conflict (user_id) do update set
                    application_status = excluded.application_status,
                    interview = excluded.interview,
                    offer = excluded.offer,
                    message = excluded.message,
                    job_match = excluded.job_match,
                    updated_at = excluded.updated_at
                """,
                userId, applicationStatus, interview, offer, message, jobMatch, Timestamp.from(now));
        return new NotificationPreferencesView(applicationStatus, interview, offer, message, jobMatch, now);
    }
}
