package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.usecase.employer.JobSitemapUseCase;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/jobs/sitemap.xml")
@Tag(name = "Public SEO", description = "Public XML sitemap of active job postings")
@io.swagger.v3.oas.annotations.security.SecurityRequirements
public class JobSitemapController {
    private final JobSitemapUseCase useCase;
    private final String publicBaseUrl;

    public JobSitemapController(
            JobSitemapUseCase useCase,
            @Value("${app.public-base-url:http://localhost:4200}") String publicBaseUrl) {
        this.useCase = useCase;
        this.publicBaseUrl = publicBaseUrl;
    }

    @GetMapping(produces = MediaType.APPLICATION_XML_VALUE)
    @Operation(summary = "XML sitemap of active public job postings")
    public ResponseEntity<String> sitemap() {
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_XML)
                .body(useCase.buildSitemapXml(publicBaseUrl));
    }
}
