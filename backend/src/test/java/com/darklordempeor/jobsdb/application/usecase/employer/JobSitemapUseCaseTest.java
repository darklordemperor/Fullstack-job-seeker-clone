package com.darklordempeor.jobsdb.application.usecase.employer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.domain.model.Job;
import com.darklordempeor.jobsdb.domain.model.JobStatus;
import com.darklordempeor.jobsdb.domain.repository.JobRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JobSitemapUseCaseTest {
    private final JobRepository jobs = mock(JobRepository.class);
    private final JobSitemapUseCase useCase = new JobSitemapUseCase(jobs);

    @Test
    void buildsValidXmlSitemapWithAndWithoutTimestamps() {
        UUID id1 = UUID.randomUUID();
        UUID id2 = UUID.randomUUID();
        UUID emp = UUID.randomUUID();
        when(jobs.findAllPublic(0, 500, "", "")).thenReturn(List.of(
                new Job(id1, emp, "Dev", "Desc", "Bangkok", null, null, "THB", JobStatus.ACTIVE, Instant.parse("2026-12-29T00:00:00Z")),
                new Job(id2, emp, "QA", "Desc", "Bangkok", null, null, "THB", JobStatus.ACTIVE, null)
        ));

        String xml = useCase.buildSitemapXml("https://jobs.example.com/");
        assertThat(xml).contains("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">");
        assertThat(xml).contains("<loc>https://jobs.example.com/jobs</loc>");
        assertThat(xml).contains("<loc>https://jobs.example.com/jobs/" + id1 + "</loc><lastmod>2026-12-29</lastmod>");
        assertThat(xml).contains("<loc>https://jobs.example.com/jobs/" + id2 + "</loc></url>");

        String fallback = useCase.buildSitemapXml("   ");
        assertThat(fallback).contains("http://localhost:4200/jobs");
        assertThat(useCase.buildSitemapXml(null)).contains("http://localhost:4200/jobs");
    }
}
