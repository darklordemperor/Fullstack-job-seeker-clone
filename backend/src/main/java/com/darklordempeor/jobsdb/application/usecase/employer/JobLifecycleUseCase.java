package com.darklordempeor.jobsdb.application.usecase.employer;

import com.darklordempeor.jobsdb.application.model.JobView;
import com.darklordempeor.jobsdb.application.port.JobLifecyclePort;
import com.darklordempeor.jobsdb.domain.exception.ForbiddenException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import com.darklordempeor.jobsdb.domain.model.Job;
import com.darklordempeor.jobsdb.domain.model.JobStatus;
import com.darklordempeor.jobsdb.domain.repository.JobRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class JobLifecycleUseCase {
    private static final Logger log = LoggerFactory.getLogger(JobLifecycleUseCase.class);
    private final JobRepository jobs;
    private final JobEnrichment enrichment;
    private final JobLifecyclePort lifecycle;
    private final Clock clock;

    @Autowired
    public JobLifecycleUseCase(JobRepository jobs, JobEnrichment enrichment, JobLifecyclePort lifecycle) {
        this(jobs, enrichment, lifecycle, Clock.systemUTC());
    }

    JobLifecycleUseCase(JobRepository jobs, JobEnrichment enrichment, JobLifecyclePort lifecycle, Clock clock) {
        this.jobs = jobs;
        this.enrichment = enrichment;
        this.lifecycle = lifecycle;
        this.clock = clock;
    }

    public JobView cloneJob(UUID employerId, UUID jobId) {
        Job source = ownedJob(employerId, jobId);
        String copyTitle = source.title().endsWith(" (Copy)") ? source.title() : source.title() + " (Copy)";
        Job cloned = jobs.save(new Job(
                UUID.randomUUID(),
                employerId,
                copyTitle,
                source.description(),
                source.location(),
                source.salaryMin(),
                source.salaryMax(),
                source.salaryCurrency(),
                JobStatus.DRAFT,
                Instant.now(clock),
                source.employmentType(),
                source.workMode()));
        return enrichment.enrich(cloned);
    }

    public JobView renewJob(UUID employerId, UUID jobId, int days) {
        Job source = ownedJob(employerId, jobId);
        int clampedDays = Math.max(1, Math.min(90, days));
        Job active = jobs.save(new Job(
                source.id(),
                source.employerId(),
                source.title(),
                source.description(),
                source.location(),
                source.salaryMin(),
                source.salaryMax(),
                source.salaryCurrency(),
                JobStatus.ACTIVE,
                source.createdAt(),
                source.employmentType(),
                source.workMode()));
        lifecycle.setExpiration(active.id(), Instant.now(clock).plus(Duration.ofDays(clampedDays)));
        return enrichment.enrich(active);
    }

    @Transactional(readOnly = true)
    public Optional<Instant> getExpiration(UUID employerId, UUID jobId) {
        ownedJob(employerId, jobId);
        return lifecycle.getExpiration(jobId);
    }

    @Transactional(readOnly = true)
    public List<UUID> listExpiringSoonJobIds(UUID employerId, int days) {
        int clamped = Math.max(1, Math.min(30, days));
        Instant now = Instant.now(clock);
        return lifecycle.findExpiringSoonJobIds(employerId, now, now.plus(Duration.ofDays(clamped)));
    }

    @Scheduled(fixedDelayString = "${jobs.expiration.poll-ms:60000}")
    public int closeExpiredJobs() {
        int closed = lifecycle.closeExpiredActiveJobs(Instant.now(clock));
        if (closed > 0) {
            log.info("Closed {} expired active job(s)", closed);
        }
        return closed;
    }

    private Job ownedJob(UUID employerId, UUID jobId) {
        Job job = jobs.findById(jobId).orElseThrow(() -> new ResourceNotFoundException("Job not found"));
        if (!job.employerId().equals(employerId)) {
            throw new ForbiddenException("Employers can only manage their own jobs");
        }
        return job;
    }
}
