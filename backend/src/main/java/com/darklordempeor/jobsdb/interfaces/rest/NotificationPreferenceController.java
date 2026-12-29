package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.NotificationPreferenceModels.NotificationPreferencesView;
import com.darklordempeor.jobsdb.application.model.NotificationPreferenceModels.UpdateNotificationPreferencesCommand;
import com.darklordempeor.jobsdb.application.usecase.notification.NotificationPreferenceUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.security.Principal;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/account/notification-preferences")
@Tag(name = "Notification Preferences", description = "Per-category notification opt-in/opt-out settings")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
public class NotificationPreferenceController {
    private final NotificationPreferenceUseCase useCase;

    public NotificationPreferenceController(NotificationPreferenceUseCase useCase) {
        this.useCase = useCase;
    }

    public record NotificationPreferencesRequest(
            boolean applicationStatus,
            boolean interview,
            boolean offer,
            boolean message,
            boolean jobMatch) {}

    @GetMapping
    @Operation(summary = "Get the authenticated user's notification category preferences")
    public ApiResponse<NotificationPreferencesView> get(Principal principal) {
        return ApiResponse.success(useCase.get(UUID.fromString(principal.getName())), "Notification preferences loaded");
    }

    @PutMapping
    @Operation(summary = "Update the authenticated user's notification category preferences")
    public ApiResponse<NotificationPreferencesView> update(Principal principal, @RequestBody NotificationPreferencesRequest req) {
        return ApiResponse.success(
                useCase.update(UUID.fromString(principal.getName()), new UpdateNotificationPreferencesCommand(
                        req.applicationStatus(), req.interview(), req.offer(), req.message(), req.jobMatch())),
                "Notification preferences saved");
    }
}
