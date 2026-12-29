package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.CandidateDataExportModels.CandidateDataExport;
import com.darklordempeor.jobsdb.application.usecase.jobseeker.CandidateDataExportUseCase;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.security.Principal;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/job-seeker/data-export")
@Tag(name = "Candidate Data Export", description = "Downloadable personal data portability export (JSON)")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
public class CandidateDataExportController {
    private final CandidateDataExportUseCase useCase;

    public CandidateDataExportController(CandidateDataExportUseCase useCase) {
        this.useCase = useCase;
    }

    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Export authenticated candidate profile, links, applications, and saved jobs as JSON")
    public ResponseEntity<CandidateDataExport> export(Principal principal) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"my-jobsdb-data.json\"")
                .body(useCase.export(UUID.fromString(principal.getName())));
    }
}
