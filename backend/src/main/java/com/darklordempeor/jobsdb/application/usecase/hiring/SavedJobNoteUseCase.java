package com.darklordempeor.jobsdb.application.usecase.hiring;

import com.darklordempeor.jobsdb.application.model.SavedJobNoteModels.SaveJobNoteCommand;
import com.darklordempeor.jobsdb.application.model.SavedJobNoteModels.SavedJobNoteView;
import com.darklordempeor.jobsdb.application.port.SavedJobNotePort;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class SavedJobNoteUseCase {
    private static final Set<String> VALID_PRIORITIES = Set.of("HIGH", "MEDIUM", "LOW");
    public static final int MAX_NOTE_LENGTH = 1000;
    private final SavedJobNotePort port;

    public SavedJobNoteUseCase(SavedJobNotePort port) {
        this.port = port;
    }

    @Transactional(readOnly = true)
    public List<SavedJobNoteView> list(UUID candidateId) {
        return port.listByCandidate(candidateId);
    }

    public SavedJobNoteView save(UUID candidateId, UUID jobId, SaveJobNoteCommand cmd) {
        String rawPriority = cmd == null ? null : cmd.priority();
        String priority = (rawPriority == null || rawPriority.isBlank()) ? "MEDIUM" : rawPriority.trim().toUpperCase(Locale.ROOT);
        if (!VALID_PRIORITIES.contains(priority)) {
            throw new DomainException("Priority must be HIGH, MEDIUM, or LOW");
        }
        String rawNote = cmd == null ? null : cmd.note();
        String note = rawNote == null ? "" : rawNote.trim();
        if (note.length() > MAX_NOTE_LENGTH) {
            throw new DomainException("Note exceeds maximum length of 1000 characters");
        }
        return port.upsert(candidateId, jobId, priority, note, Instant.now());
    }

    public void delete(UUID candidateId, UUID jobId) {
        port.delete(candidateId, jobId);
    }
}
