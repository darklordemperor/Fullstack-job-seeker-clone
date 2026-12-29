package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.JobView;
import com.darklordempeor.jobsdb.application.usecase.employer.JobQueryUseCase;
import com.darklordempeor.jobsdb.domain.model.Job;
import com.darklordempeor.jobsdb.domain.model.JobCriteria;
import com.darklordempeor.jobsdb.domain.model.JobSort;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.concurrent.TimeUnit;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/jobs/feed.xml")
@Tag(name = "Public SEO", description = "Public RSS 2.0 feed of active job postings")
@SecurityRequirements
public class JobRssFeedController {
    private static final MediaType RSS_XML = MediaType.parseMediaType("application/rss+xml;charset=UTF-8");

    private final JobQueryUseCase jobs;
    private final String publicBaseUrl;

    public JobRssFeedController(
            JobQueryUseCase jobs,
            @Value("${app.public-base-url:http://localhost:4200}") String publicBaseUrl) {
        this.jobs = jobs;
        this.publicBaseUrl = publicBaseUrl.endsWith("/")
                ? publicBaseUrl.substring(0, publicBaseUrl.length() - 1)
                : publicBaseUrl;
    }

    @GetMapping(produces = "application/rss+xml")
    @Operation(summary = "Public RSS 2.0 feed of latest active jobs with optional keyword and location filters")
    public ResponseEntity<String> feed(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String location) {
        var result = jobs.browse(0, 8, new JobCriteria(q, location, null, null, null, null, null, JobSort.NEWEST, null));
        String xml = buildRss(result.content());
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(300, TimeUnit.SECONDS).cachePublic())
                .contentType(RSS_XML)
                .body(xml);
    }

    String buildRss(List<JobView> items) {
        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
        sb.append("<rss version=\"2.0\">\n<channel>\n");
        sb.append("  <title>JobsDB Latest Opportunities</title>\n");
        sb.append("  <link>").append(escapeXml(publicBaseUrl + "/jobs")).append("</link>\n");
        sb.append("  <description>Latest active job postings on JobsDB</description>\n");
        for (JobView view : items) {
            Job job = view.job();
            String link = publicBaseUrl + "/jobs/" + job.id();
            sb.append("  <item>\n");
            sb.append("    <title>").append(escapeXml(job.title())).append("</title>\n");
            sb.append("    <link>").append(escapeXml(link)).append("</link>\n");
            sb.append("    <guid isPermaLink=\"true\">").append(escapeXml(link)).append("</guid>\n");
            String summary = job.description() == null ? "" : job.description();
            if (summary.length() > 280) {
                summary = summary.substring(0, 280) + "...";
            }
            sb.append("    <description>").append(escapeXml(summary)).append("</description>\n");
            if (job.createdAt() != null) {
                sb.append("    <pubDate>")
                        .append(DateTimeFormatter.RFC_1123_DATE_TIME.format(job.createdAt().atOffset(ZoneOffset.UTC)))
                        .append("</pubDate>\n");
            }
            sb.append("  </item>\n");
        }
        sb.append("</channel>\n</rss>\n");
        return sb.toString();
    }

    private String escapeXml(String value) {
        if (value == null) return "";
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;");
    }
}
