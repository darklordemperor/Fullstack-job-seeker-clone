package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.usecase.hiring.ApplicantTagNoteUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Tag(name = "Applicant Tags & Notes", description = "Private employer applicant tags and private candidate application notes")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
public class ApplicantTagNoteController {
    private final ApplicantTagNoteUseCase useCase;

    public ApplicantTagNoteController(ApplicantTagNoteUseCase useCase) {
        this.useCase = useCase;
    }

    public record TagRequest(@NotBlank @Size(max = 40) String tag) {}
    public record NoteRequest(@Size(max = 2000) String note) {}

    @GetMapping("/api/employer/applications/{applicationId}/tags")
    @Operation(summary = "List private employer tags on an application")
    public ApiResponse<List<String>> listTags(Principal principal, @PathVariable UUID applicationId) {
        return ApiResponse.success(useCase.listEmployerTags(UUID.fromString(principal.getName()), applicationId), "Tags loaded");
    }

    @GetMapping("/api/employer/jobs/{jobId}/tags")
    @Operation(summary = "List all private employer tags grouped by application ID for an owned job")
    public ApiResponse<Map<UUID, List<String>>> listJobTags(Principal principal, @PathVariable UUID jobId) {
        return ApiResponse.success(useCase.listJobTags(UUID.fromString(principal.getName()), jobId), "Job tags loaded");
    }

    @PostMapping("/api/employer/applications/{applicationId}/tags")
    @Operation(summary = "Attach a private employer tag to an application")
    public ApiResponse<List<String>> addTag(
            Principal principal,
            @PathVariable UUID applicationId,
            @Valid @RequestBody TagRequest request) {
        return ApiResponse.success(useCase.addEmployerTag(UUID.fromString(principal.getName()), applicationId, request.tag()), "Tag added");
    }

    @DeleteMapping("/api/employer/applications/{applicationId}/tags/{tag}")
    @Operation(summary = "Remove a private employer tag from an application")
    public ApiResponse<List<String>> removeTag(
            Principal principal,
            @PathVariable UUID applicationId,
            @PathVariable String tag) {
        return ApiResponse.success(useCase.removeEmployerTag(UUID.fromString(principal.getName()), applicationId, tag), "Tag removed");
    }

    @GetMapping("/api/job-seeker/applications/{applicationId}/note")
    @Operation(summary = "Read the candidate's private personal note for an application")
    public ApiResponse<Map<String, String>> getNote(Principal principal, @PathVariable UUID applicationId) {
        return ApiResponse.success(Map.of("note", useCase.getCandidateNote(UUID.fromString(principal.getName()), applicationId)), "Note loaded");
    }

    @PutMapping("/api/job-seeker/applications/{applicationId}/note")
    @Operation(summary = "Save the candidate's private personal note for an application")
    public ApiResponse<Map<String, String>> saveNote(
            Principal principal,
            @PathVariable UUID applicationId,
            @Valid @RequestBody NoteRequest request) {
        return ApiResponse.success(Map.of("note", useCase.saveCandidateNote(UUID.fromString(principal.getName()), applicationId, request.note())), "Note saved");
    }
}
