package com.darklordempeor.jobsdb.interfaces.dto.request;

import jakarta.validation.constraints.NotNull;
import java.util.Map;
import java.util.UUID;

public record ScreeningAnswersRequest(@NotNull Map<UUID, String> answers) {
}
