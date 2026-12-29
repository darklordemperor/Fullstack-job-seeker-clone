package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.SavedJobNoteModels.SavedJobNoteView;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface SavedJobNotePort {
    List<SavedJobNoteView> listByCandidate(UUID candidateId);
    SavedJobNoteView upsert(UUID candidateId, UUID jobId, String priority, String note, Instant now);
    void delete(UUID candidateId, UUID jobId);
}
