package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.port.ScreeningPort;
import com.darklordempeor.jobsdb.domain.model.ScreeningQuestion;
import java.sql.Timestamp;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcScreeningAdapter implements ScreeningPort {
    private static final String DELIMITER = "\u001F";
    private final JdbcTemplate jdbc;

    public JdbcScreeningAdapter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<ScreeningQuestion.Question> listQuestions(UUID jobId) {
        return jdbc.query(
                "select * from job_screening_questions where job_id = ? order by position asc, id asc",
                (rs, rowNum) -> {
                    String rawOptions = rs.getString("options_text");
                    List<String> options = rawOptions == null || rawOptions.isBlank()
                            ? List.of()
                            : Arrays.asList(rawOptions.split(DELIMITER, -1));
                    return new ScreeningQuestion.Question(
                            rs.getObject("id", UUID.class),
                            rs.getObject("job_id", UUID.class),
                            rs.getInt("position"),
                            rs.getString("prompt"),
                            ScreeningQuestion.Kind.valueOf(rs.getString("kind")),
                            options,
                            rs.getBoolean("required"),
                            rs.getString("knockout_answer"));
                },
                jobId);
    }

    @Override
    public List<ScreeningQuestion.Question> replaceQuestions(UUID jobId, List<ScreeningQuestion.Question> questions) {
        jdbc.update("delete from job_screening_questions where job_id = ?", jobId);
        for (ScreeningQuestion.Question q : questions) {
            String encodedOptions = q.options() == null || q.options().isEmpty() ? null : String.join(DELIMITER, q.options());
            jdbc.update(
                    """
                    insert into job_screening_questions (id, job_id, position, prompt, kind, options_text, required, knockout_answer)
                    values (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    q.id(), q.jobId(), q.position(), q.prompt(), q.kind().name(), encodedOptions, q.required(), q.knockoutAnswer());
        }
        return listQuestions(jobId);
    }

    @Override
    public Optional<ApplicationOwners> findApplicationOwners(UUID applicationId) {
        return jdbc.query(
                """
                select a.id, a.job_id, j.employer_id, a.job_seeker_id
                from applications a
                join jobs j on j.id = a.job_id
                where a.id = ?
                """,
                (rs, rowNum) -> new ApplicationOwners(
                        rs.getObject("id", UUID.class),
                        rs.getObject("job_id", UUID.class),
                        rs.getObject("employer_id", UUID.class),
                        rs.getObject("job_seeker_id", UUID.class)),
                applicationId).stream().findFirst();
    }

    @Override
    public List<ScreeningQuestion.Answer> saveAnswers(UUID applicationId, List<ScreeningQuestion.Answer> answers) {
        jdbc.update("delete from application_screening_answers where application_id = ?", applicationId);
        for (ScreeningQuestion.Answer a : answers) {
            jdbc.update(
                    """
                    insert into application_screening_answers (id, application_id, question_id, prompt_snapshot, answer, matched_knockout, created_at)
                    values (?, ?, ?, ?, ?, ?, ?)
                    """,
                    a.id(), a.applicationId(), a.questionId(), a.promptSnapshot(), a.answer(), a.matchedKnockout(), Timestamp.from(a.createdAt()));
        }
        return listAnswers(applicationId);
    }

    @Override
    public List<ScreeningQuestion.Answer> listAnswers(UUID applicationId) {
        return jdbc.query(
                "select * from application_screening_answers where application_id = ? order by created_at asc, id asc",
                (rs, rowNum) -> new ScreeningQuestion.Answer(
                        rs.getObject("id", UUID.class),
                        rs.getObject("application_id", UUID.class),
                        rs.getObject("question_id", UUID.class),
                        rs.getString("prompt_snapshot"),
                        rs.getString("answer"),
                        rs.getBoolean("matched_knockout"),
                        rs.getTimestamp("created_at").toInstant()),
                applicationId);
    }
}
