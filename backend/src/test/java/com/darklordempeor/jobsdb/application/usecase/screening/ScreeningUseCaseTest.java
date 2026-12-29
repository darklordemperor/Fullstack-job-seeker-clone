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
import com.darklordempeor.jobsdb.domain.exception.ForbiddenException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import com.darklordempeor.jobsdb.domain.model.Job;
import com.darklordempeor.jobsdb.domain.model.JobStatus;
import com.darklordempeor.jobsdb.domain.model.ScreeningQuestion;
import com.darklordempeor.jobsdb.domain.repository.JobRepository;
import com.darklordempeor.jobsdb.domain.service.ScreeningRules;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ScreeningUseCaseTest {
    @Test
    void configuresListsAndEvaluatesScreeningQuestionsAndAnswers() {
        ScreeningPort port = mock(ScreeningPort.class);
        JobRepository jobs = mock(JobRepository.class);
        ScreeningUseCase useCase = new ScreeningUseCase(port, jobs);

        UUID employerId = UUID.randomUUID();
        UUID candidateId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();
        UUID appId = UUID.randomUUID();
        UUID q1Id = UUID.randomUUID();
        UUID q2Id = UUID.randomUUID();
        UUID q3Id = UUID.randomUUID();

        when(jobs.findById(jobId)).thenReturn(Optional.of(
                new Job(jobId, employerId, "Java Dev", "Desc", "Bangkok", 70000, 90000, "THB", JobStatus.ACTIVE, Instant.now())));
        when(port.replaceQuestions(eq(jobId), any())).thenAnswer(inv -> inv.getArgument(1));

        List<ScreeningQuestion.Question> saved = useCase.saveQuestions(employerId, jobId, List.of(
                new ScreeningQuestion.Question(q1Id, jobId, 0, "Work authorization?", ScreeningQuestion.Kind.YES_NO, null, true, "NO"),
                new ScreeningQuestion.Question(q2Id, jobId, 1, "Preferred work mode?", ScreeningQuestion.Kind.SINGLE_CHOICE, List.of("Hybrid", "Remote", "Hybrid", " "), true, "  "),
                new ScreeningQuestion.Question(null, jobId, 2, "Optional note?", ScreeningQuestion.Kind.SHORT_TEXT, List.of(), false, null)));
        assertEquals(3, saved.size());
        assertEquals(List.of("YES", "NO"), saved.get(0).options());
        assertEquals(List.of("Hybrid", "Remote"), saved.get(1).options());

        when(port.listQuestions(jobId)).thenReturn(saved);
        assertEquals(3, useCase.publicQuestions(jobId).size());
        assertThrows(ResourceNotFoundException.class, () -> useCase.publicQuestions(UUID.randomUUID()));
        assertThrows(ResourceNotFoundException.class, () -> useCase.saveQuestions(employerId, UUID.randomUUID(), List.of()));
        assertThrows(ForbiddenException.class, () -> useCase.saveQuestions(UUID.randomUUID(), jobId, List.of()));

        when(port.findApplicationOwners(appId)).thenReturn(Optional.of(
                new ScreeningPort.ApplicationOwners(appId, jobId, employerId, candidateId)));
        when(port.saveAnswers(eq(appId), any())).thenAnswer(inv -> inv.getArgument(1));

        List<ScreeningQuestion.Answer> answers = useCase.submitAnswers(candidateId, appId, Map.of(q1Id, "NO", q2Id, "Remote"));
        assertEquals(2, answers.size());
        assertTrue(answers.get(0).matchedKnockout());
        assertFalse(answers.get(1).matchedKnockout());

        when(port.listAnswers(appId)).thenReturn(answers);
        assertEquals(2, useCase.employerAnswers(employerId, appId).size());
        assertEquals(2, useCase.candidateAnswers(candidateId, appId).size());
        assertThrows(ResourceNotFoundException.class, () -> useCase.employerAnswers(UUID.randomUUID(), appId));
        assertThrows(ResourceNotFoundException.class, () -> useCase.candidateAnswers(UUID.randomUUID(), appId));
        assertThrows(ResourceNotFoundException.class, () -> useCase.submitAnswers(UUID.randomUUID(), appId, Map.of()));
        assertThrows(DomainException.class, () -> useCase.submitAnswers(candidateId, appId, Map.of(q1Id, "YES")));

        // Exercise remaining ScreeningRules branches
        assertEquals(List.of(), ScreeningRules.normalizeQuestions(jobId, null));
        assertEquals(List.of(), ScreeningRules.normalizeQuestions(jobId, List.of()));
        List<ScreeningQuestion.Question> tooMany = new ArrayList<>();
        for (int i = 0; i < 16; i++) {
            tooMany.add(new ScreeningQuestion.Question(UUID.randomUUID(), jobId, i, "Q" + i, ScreeningQuestion.Kind.SHORT_TEXT, List.of(), false, null));
        }
        assertThrows(DomainException.class, () -> ScreeningRules.normalizeQuestions(jobId, tooMany));
        assertThrows(DomainException.class, () -> ScreeningRules.normalizeQuestions(jobId, List.of(
                new ScreeningQuestion.Question(q3Id, jobId, 0, null, ScreeningQuestion.Kind.SHORT_TEXT, List.of(), false, null))));
        assertThrows(DomainException.class, () -> ScreeningRules.normalizeQuestions(jobId, List.of(
                new ScreeningQuestion.Question(q3Id, jobId, 0, "  ", ScreeningQuestion.Kind.SHORT_TEXT, List.of(), false, null))));
        assertThrows(DomainException.class, () -> ScreeningRules.normalizeQuestions(jobId, List.of(
                new ScreeningQuestion.Question(q3Id, jobId, 0, "a".repeat(501), ScreeningQuestion.Kind.SHORT_TEXT, List.of(), false, null))));
        assertThrows(DomainException.class, () -> ScreeningRules.normalizeQuestions(jobId, List.of(
                new ScreeningQuestion.Question(q3Id, jobId, 0, "Valid", null, List.of(), false, null))));
        assertThrows(DomainException.class, () -> ScreeningRules.normalizeQuestions(jobId, List.of(
                new ScreeningQuestion.Question(q3Id, jobId, 0, "Choice", ScreeningQuestion.Kind.SINGLE_CHOICE, List.of("OnlyOne"), true, null))));

        assertThrows(DomainException.class, () -> ScreeningRules.evaluateAnswers(appId, saved, null, Instant.now()));
        assertThrows(DomainException.class, () -> ScreeningRules.evaluateAnswers(appId, saved, Map.of(q1Id, "MAYBE", q2Id, "Remote"), Instant.now()));
        assertThrows(DomainException.class, () -> ScreeningRules.evaluateAnswers(appId, saved, Map.of(q1Id, "YES", q2Id, "InvalidChoice"), Instant.now()));
        assertThrows(DomainException.class, () -> ScreeningRules.evaluateAnswers(appId, saved, Map.of(q1Id, "YES", q2Id, "Remote", saved.get(2).id(), "x".repeat(1001)), Instant.now()));
    }
}
