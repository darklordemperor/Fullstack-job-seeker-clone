package com.darklordempeor.jobsdb.application.usecase.screening;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.port.ScreeningPort;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.model.Job;
import com.darklordempeor.jobsdb.domain.model.JobStatus;
import com.darklordempeor.jobsdb.domain.model.ScreeningQuestion;
import com.darklordempeor.jobsdb.domain.repository.JobRepository;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ScreeningUseCaseTest {
    @Test
    void configuresQuestionsAndEvaluatesKnockoutAnswers() {
        ScreeningPort port = mock(ScreeningPort.class);
        JobRepository jobs = mock(JobRepository.class);
        ScreeningUseCase useCase = new ScreeningUseCase(port, jobs);

        UUID employerId = UUID.randomUUID();
        UUID candidateId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();
        UUID appId = UUID.randomUUID();
        UUID q1Id = UUID.randomUUID();
        UUID q2Id = UUID.randomUUID();

        when(jobs.findById(jobId)).thenReturn(Optional.of(
                new Job(jobId, employerId, "Java Dev", "Desc", "Bangkok", 70000, 90000, "THB", JobStatus.ACTIVE, Instant.now())));
        when(port.replaceQuestions(eq(jobId), any())).thenAnswer(inv -> inv.getArgument(1));

        List<ScreeningQuestion.Question> saved = useCase.saveQuestions(employerId, jobId, List.of(
                new ScreeningQuestion.Question(q1Id, jobId, 0, "Work authorization in Thailand?", ScreeningQuestion.Kind.YES_NO, List.of(), true, "NO"),
                new ScreeningQuestion.Question(q2Id, jobId, 1, "Preferred work mode?", ScreeningQuestion.Kind.SINGLE_CHOICE, List.of("Hybrid", "Remote"), true, null)));
        assertEquals(2, saved.size());
        assertEquals(List.of("YES", "NO"), saved.get(0).options());

        when(port.findApplicationOwners(appId)).thenReturn(Optional.of(
                new ScreeningPort.ApplicationOwners(appId, jobId, employerId, candidateId)));
        when(port.listQuestions(jobId)).thenReturn(saved);
        when(port.saveAnswers(eq(appId), any())).thenAnswer(inv -> inv.getArgument(1));

        List<ScreeningQuestion.Answer> answers = useCase.submitAnswers(candidateId, appId, Map.of(q1Id, "NO", q2Id, "Remote"));
        assertEquals(2, answers.size());
        assertTrue(answers.get(0).matchedKnockout());
        assertFalse(answers.get(1).matchedKnockout());

        assertThrows(DomainException.class, () -> useCase.submitAnswers(candidateId, appId, Map.of(q1Id, "YES")));
    }
}
