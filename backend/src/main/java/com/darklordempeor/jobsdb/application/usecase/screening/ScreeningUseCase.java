package com.darklordempeor.jobsdb.application.usecase.screening;

import com.darklordempeor.jobsdb.application.port.ScreeningPort;
import com.darklordempeor.jobsdb.domain.exception.ForbiddenException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import com.darklordempeor.jobsdb.domain.model.Job;
import com.darklordempeor.jobsdb.domain.model.ScreeningQuestion;
import com.darklordempeor.jobsdb.domain.repository.JobRepository;
import com.darklordempeor.jobsdb.domain.service.ScreeningRules;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ScreeningUseCase {
    private final ScreeningPort screening;
    private final JobRepository jobs;

    public ScreeningUseCase(ScreeningPort screening, JobRepository jobs) {
        this.screening = screening;
        this.jobs = jobs;
    }

    @Transactional(readOnly = true)
    public List<ScreeningQuestion.Question> publicQuestions(UUID jobId) {
        jobs.findById(jobId).orElseThrow(() -> new ResourceNotFoundException("Job not found"));
        return screening.listQuestions(jobId);
    }

    public List<ScreeningQuestion.Question> saveQuestions(UUID employerId, UUID jobId, List<ScreeningQuestion.Question> questions) {
        Job job = jobs.findById(jobId).orElseThrow(() -> new ResourceNotFoundException("Job not found"));
        if (!job.employerId().equals(employerId)) {
            throw new ForbiddenException("Employers can only configure screening questions for their own jobs");
        }
        List<ScreeningQuestion.Question> normalized = ScreeningRules.normalizeQuestions(jobId, questions);
        return screening.replaceQuestions(jobId, normalized);
    }

    public List<ScreeningQuestion.Answer> submitAnswers(UUID candidateId, UUID applicationId, Map<UUID, String> answers) {
        ScreeningPort.ApplicationOwners owners = screening.findApplicationOwners(applicationId)
                .filter(o -> o.candidateId().equals(candidateId))
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        List<ScreeningQuestion.Question> questions = screening.listQuestions(owners.jobId());
        List<ScreeningQuestion.Answer> evaluated = ScreeningRules.evaluateAnswers(applicationId, questions, answers, Instant.now());
        return screening.saveAnswers(applicationId, evaluated);
    }

    @Transactional(readOnly = true)
    public List<ScreeningQuestion.Answer> employerAnswers(UUID employerId, UUID applicationId) {
        ScreeningPort.ApplicationOwners owners = screening.findApplicationOwners(applicationId)
                .filter(o -> o.employerId().equals(employerId))
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        return screening.listAnswers(owners.applicationId());
    }

    @Transactional(readOnly = true)
    public List<ScreeningQuestion.Answer> candidateAnswers(UUID candidateId, UUID applicationId) {
        ScreeningPort.ApplicationOwners owners = screening.findApplicationOwners(applicationId)
                .filter(o -> o.candidateId().equals(candidateId))
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        return screening.listAnswers(owners.applicationId());
    }
}
