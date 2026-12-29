package com.darklordempeor.jobsdb.application.usecase.employer;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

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
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JobLifecycleUseCaseTest {
    private static final Instant NOW = Instant.parse("2026-12-29T00:00:00Z");

    @Test
    void clonesRenewsAndAutoClosesExpiredJobs() {
        JobRepository jobs = mock(JobRepository.class);
        JobEnrichment enrichment = mock(JobEnrichment.class);
        JobLifecyclePort port = mock(JobLifecyclePort.class);
        JobLifecycleUseCase useCase = new JobLifecycleUseCase(jobs, enrichment, port, Clock.fixed(NOW, ZoneOffset.UTC));
        new JobLifecycleUseCase(jobs, enrichment, port);

        UUID employerId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();
        Job existing = new Job(jobId, employerId, "Engineer", "Desc", "Bangkok", 80000, 120000, "THB", JobStatus.CLOSED, NOW.minusSeconds(3600));
        when(jobs.findById(jobId)).thenReturn(Optional.of(existing));
        when(jobs.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(enrichment.enrich(any(Job.class))).thenAnswer(inv -> new JobView(inv.getArgument(0, Job.class), "Acme", 0L));

        JobView cloned = useCase.cloneJob(employerId, jobId);
        assertEquals("Engineer (Copy)", cloned.job().title());
        assertEquals(JobStatus.DRAFT, cloned.job().status());

        Job alreadyCopy = new Job(jobId, employerId, "Engineer (Copy)", "Desc", "Bangkok", 80000, 120000, "THB", JobStatus.DRAFT, NOW);
        when(jobs.findById(jobId)).thenReturn(Optional.of(alreadyCopy));
        assertEquals("Engineer (Copy)", useCase.cloneJob(employerId, jobId).job().title());

        JobView renewed = useCase.renewJob(employerId, jobId, 30);
        assertEquals(JobStatus.ACTIVE, renewed.job().status());
        verify(port).setExpiration(eq(jobId), eq(NOW.plus(Duration.ofDays(30))));

        when(port.getExpiration(jobId)).thenReturn(Optional.of(NOW.plus(Duration.ofDays(30))));
        assertEquals(Optional.of(NOW.plus(Duration.ofDays(30))), useCase.getExpiration(employerId, jobId));

        when(port.findExpiringSoonJobIds(employerId, NOW, NOW.plus(Duration.ofDays(7)))).thenReturn(java.util.List.of(jobId));
        assertEquals(java.util.List.of(jobId), useCase.listExpiringSoonJobIds(employerId, 7));

        when(port.closeExpiredActiveJobs(NOW)).thenReturn(3);
        assertEquals(3, useCase.closeExpiredJobs());
        when(port.closeExpiredActiveJobs(NOW)).thenReturn(0);
        assertEquals(0, useCase.closeExpiredJobs());

        assertThrows(ForbiddenException.class, () -> useCase.cloneJob(UUID.randomUUID(), jobId));
        assertThrows(ResourceNotFoundException.class, () -> useCase.renewJob(employerId, UUID.randomUUID(), 15));
    }
}
