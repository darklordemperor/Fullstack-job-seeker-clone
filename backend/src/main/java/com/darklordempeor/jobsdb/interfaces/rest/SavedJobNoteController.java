package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.SavedJobNoteModels.SaveJobNoteCommand;
import com.darklordempeor.jobsdb.application.model.SavedJobNoteModels.SavedJobNoteView;
import com.darklordempeor.jobsdb.application.usecase.hiring.SavedJobNoteUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.security.Principal;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/job-seeker/saved-jobs")
@Tag(name = "Saved Job Notes", description = "Private candidate priority tags and notes for saved jobs")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
public class SavedJobNoteController {
    private final SavedJobNoteUseCase useCase;

    public SavedJobNoteController(SavedJobNoteUseCase useCase) {
        this.useCase = useCase;
    }

    public record SavedJobNoteRequest(String priority, @Size(max = 1000) String note) {}

    @GetMapping("/notes")
    @Operation(summary = "List the candidate's private notes and priorities for saved jobs")
    public ApiResponse<List<SavedJobNoteView>> list(Principal principal) {
        return ApiResponse.success(useCase.list(UUID.fromString(principal.getName())), "Saved job notes loaded");
    }

    @PutMapping("/{jobId}/note")
    @Operation(summary = "Save or update a private priority and note for a saved job")
    public ApiResponse<SavedJobNoteView> save(
            Principal principal,
            @PathVariable UUID jobId,
            @Valid @RequestBody SavedJobNoteRequest request) {
        return ApiResponse.success(
                useCase.save(UUID.fromString(principal.getName()), jobId, new SaveJobNoteCommand(request.priority(), request.note())),
                "Saved job note updated");
    }

    @DeleteMapping("/{jobId}/note")
    @Operation(summary = "Remove a private note for a saved job")
    public ApiResponse<Void> delete(Principal principal, @PathVariable UUID jobId) {
        useCase.delete(UUID.fromString(principal.getName()), jobId);
        return ApiResponse.success(null, "Saved job note deleted");
    }
}
