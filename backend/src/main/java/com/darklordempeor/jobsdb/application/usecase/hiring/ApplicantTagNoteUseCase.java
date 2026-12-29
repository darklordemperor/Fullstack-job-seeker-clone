package com.darklordempeor.jobsdb.application.usecase.hiring;

import com.darklordempeor.jobsdb.application.port.ApplicantTagNotePort;
import com.darklordempeor.jobsdb.domain.exception.ConflictException;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ApplicantTagNoteUseCase {
    public static final int MAX_TAGS_PER_APPLICATION = 10;
    public static final int MAX_TAG_LENGTH = 40;
    public static final int MAX_NOTE_LENGTH = 2000;

    private final ApplicantTagNotePort port;

    public ApplicantTagNoteUseCase(ApplicantTagNotePort port) {
        this.port = port;
    }

    @Transactional(readOnly = true)
    public List<String> listEmployerTags(UUID employerId, UUID applicationId) {
        requireEmployer(employerId, applicationId);
        return port.listTags(applicationId);
    }

    @Transactional(readOnly = true)
    public Map<UUID, List<String>> listJobTags(UUID employerId, UUID jobId) {
        return port.listTagsByJob(employerId, jobId);
    }

    public List<String> addEmployerTag(UUID employerId, UUID applicationId, String rawTag) {
        requireEmployer(employerId, applicationId);
        if (rawTag == null || rawTag.isBlank()) {
            throw new DomainException("Tag cannot be blank");
        }
        String tag = rawTag.trim();
        if (tag.length() > MAX_TAG_LENGTH) {
            throw new DomainException("Tag exceeds maximum length of 40 characters");
        }
        List<String> existing = port.listTags(applicationId);
        if (!existing.contains(tag) && existing.size() >= MAX_TAGS_PER_APPLICATION) {
            throw new ConflictException("At most 10 tags can be attached to an application");
        }
        port.addTag(applicationId, employerId, tag, Instant.now());
        return port.listTags(applicationId);
    }

    public List<String> removeEmployerTag(UUID employerId, UUID applicationId, String tag) {
        requireEmployer(employerId, applicationId);
        port.removeTag(applicationId, tag == null ? "" : tag.trim());
        return port.listTags(applicationId);
    }

    @Transactional(readOnly = true)
    public String getCandidateNote(UUID candidateId, UUID applicationId) {
        requireCandidate(candidateId, applicationId);
        return port.getCandidateNote(applicationId).orElse("");
    }

    public String saveCandidateNote(UUID candidateId, UUID applicationId, String rawNote) {
        requireCandidate(candidateId, applicationId);
        String note = rawNote == null ? "" : rawNote.trim();
        if (note.length() > MAX_NOTE_LENGTH) {
            throw new DomainException("Personal note exceeds maximum length of 2000 characters");
        }
        port.saveCandidateNote(applicationId, candidateId, note, Instant.now());
        return note;
    }

    private void requireEmployer(UUID employerId, UUID applicationId) {
        port.findOwners(applicationId)
                .filter(o -> o.employerId().equals(employerId))
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
    }

    private void requireCandidate(UUID candidateId, UUID applicationId) {
        port.findOwners(applicationId)
                .filter(o -> o.candidateId().equals(candidateId))
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
    }
}
