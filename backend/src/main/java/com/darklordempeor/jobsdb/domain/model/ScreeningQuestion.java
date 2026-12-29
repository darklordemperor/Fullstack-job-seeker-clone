package com.darklordempeor.jobsdb.domain.model;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ScreeningQuestion {
    private ScreeningQuestion() {}

    public enum Kind {
        YES_NO,
        SINGLE_CHOICE,
        SHORT_TEXT
    }

    public record Question(
            UUID id,
            UUID jobId,
            int position,
            String prompt,
            Kind kind,
            List<String> options,
            boolean required,
            String knockoutAnswer) {}

    public record Answer(
            UUID id,
            UUID applicationId,
            UUID questionId,
            String promptSnapshot,
            String answer,
            boolean matchedKnockout,
            Instant createdAt) {}
}
