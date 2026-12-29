package com.darklordempeor.jobsdb.application.usecase.employer;

import com.darklordempeor.jobsdb.domain.model.Job;
import com.darklordempeor.jobsdb.domain.repository.JobRepository;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class JobSitemapUseCase {
    private static final int MAX_SITEMAP_JOBS = 500;
    private final JobRepository jobs;

    public JobSitemapUseCase(JobRepository jobs) {
        this.jobs = jobs;
    }

    public String buildSitemapXml(String baseUrl) {
        String cleanBase = (baseUrl == null || baseUrl.isBlank()) ? "http://localhost:4200" : baseUrl.trim().replaceAll("/+$", "");
        List<Job> activeJobs = jobs.findAllPublic(0, MAX_SITEMAP_JOBS, "", "");
        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
        sb.append("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");
        sb.append("  <url><loc>").append(escapeXml(cleanBase)).append("/jobs</loc></url>\n");
        for (Job job : activeJobs) {
            sb.append("  <url><loc>").append(escapeXml(cleanBase)).append("/jobs/").append(job.id()).append("</loc>");
            if (job.createdAt() != null) {
                sb.append("<lastmod>").append(DateTimeFormatter.ISO_LOCAL_DATE.format(job.createdAt().atZone(ZoneOffset.UTC))).append("</lastmod>");
            }
            sb.append("</url>\n");
        }
        sb.append("</urlset>\n");
        return sb.toString();
    }

    private String escapeXml(String value) {
        return value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }
}
