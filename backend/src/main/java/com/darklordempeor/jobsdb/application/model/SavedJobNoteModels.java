package com.darklordempeor.jobsdb.application.model;

import java.time.Instant;
import java.util.UUID;

public final class SavedJobNoteModels {
    private SavedJobNoteModels() {}

    public record SavedJobNoteView(UUID jobId, String priority, String note, Instant updatedAt) {}
    public record SaveJobNoteCommand(String priority, String note) {}
}
