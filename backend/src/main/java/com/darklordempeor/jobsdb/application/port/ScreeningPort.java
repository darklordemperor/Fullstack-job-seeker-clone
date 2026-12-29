package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.domain.model.ScreeningQuestion;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ScreeningPort {
    record ApplicationOwners(UUID applicationId, UUID jobId, UUID employerId, UUID candidateId) {}

    List<ScreeningQuestion.Question> listQuestions(UUID jobId);

    List<ScreeningQuestion.Question> replaceQuestions(UUID jobId, List<ScreeningQuestion.Question> questions);

    Optional<ApplicationOwners> findApplicationOwners(UUID applicationId);

    List<ScreeningQuestion.Answer> saveAnswers(UUID applicationId, List<ScreeningQuestion.Answer> answers);

    List<ScreeningQuestion.Answer> listAnswers(UUID applicationId);
}
