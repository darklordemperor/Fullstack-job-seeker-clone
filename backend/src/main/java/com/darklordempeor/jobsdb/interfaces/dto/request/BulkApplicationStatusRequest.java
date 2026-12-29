package com.darklordempeor.jobsdb.interfaces.dto.request;

import com.darklordempeor.jobsdb.domain.model.ApplicationStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

public record BulkApplicationStatusRequest(
        @NotEmpty @Size(max = 50) List<@Valid Item> items,
        @NotNull ApplicationStatus status,
        @NotBlank @Size(max = 1000) String reason) {

    public record Item(
            @NotNull UUID applicationId,
            @NotNull ApplicationStatus expectedStatus) {}
}
