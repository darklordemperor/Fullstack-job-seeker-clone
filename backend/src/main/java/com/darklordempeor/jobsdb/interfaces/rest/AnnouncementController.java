package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.AnnouncementModels.AnnouncementView;
import com.darklordempeor.jobsdb.application.usecase.admin.AnnouncementUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.security.Principal;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AnnouncementController {
    private final AnnouncementUseCase useCase;

    public AnnouncementController(AnnouncementUseCase useCase) {
        this.useCase = useCase;
    }

    public record CreateAnnouncementRequest(@NotBlank String title, @NotBlank String message, String severity) {}

    @GetMapping("/api/announcements/active")
    @SecurityRequirements
    public ApiResponse<List<AnnouncementView>> active() {
        return ApiResponse.success(useCase.listActive(), "Active announcements loaded");
    }

    @GetMapping("/api/admin/announcements")
    public ApiResponse<List<AnnouncementView>> listAll() {
        return ApiResponse.success(useCase.listAll(), "Announcements loaded");
    }

    @PostMapping("/api/admin/announcements")
    public ApiResponse<AnnouncementView> create(
            Principal principal,
            @Valid @RequestBody CreateAnnouncementRequest request) {
        return ApiResponse.success(
                useCase.create(UUID.fromString(principal.getName()), request.title(), request.message(), request.severity()),
                "Announcement created");
    }

    @DeleteMapping("/api/admin/announcements/{id}")
    public ApiResponse<Void> deactivate(Principal principal, @PathVariable UUID id) {
        useCase.deactivate(UUID.fromString(principal.getName()), id);
        return ApiResponse.success(null, "Announcement deactivated");
    }
}
