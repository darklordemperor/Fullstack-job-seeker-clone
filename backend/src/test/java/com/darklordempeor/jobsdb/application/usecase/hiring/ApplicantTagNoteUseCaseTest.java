package com.darklordempeor.jobsdb.application.usecase.hiring;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.port.ApplicantTagNotePort;
import com.darklordempeor.jobsdb.domain.exception.ConflictException;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ApplicantTagNoteUseCaseTest {
    @Test
    void managesEmployerTagsAndCandidateNotesWithBoundaries() {
        ApplicantTagNotePort port = mock(ApplicantTagNotePort.class);
        ApplicantTagNoteUseCase useCase = new ApplicantTagNoteUseCase(port);

        UUID employerId = UUID.randomUUID();
        UUID candidateId = UUID.randomUUID();
        UUID appId = UUID.randomUUID();

        when(port.findOwners(appId)).thenReturn(Optional.of(new ApplicantTagNotePort.Owners(appId, employerId, candidateId)));
        when(port.listTags(appId)).thenReturn(List.of("Strong Java"));
        UUID jobId = UUID.randomUUID();
        when(port.listTagsByJob(employerId, jobId)).thenReturn(Map.of(appId, List.of("Strong Java")));
        assertEquals(Map.of(appId, List.of("Strong Java")), useCase.listJobTags(employerId, jobId));

        assertEquals(List.of("Strong Java"), useCase.listEmployerTags(employerId, appId));
        useCase.addEmployerTag(employerId, appId, "  Top Pick  ");
        verify(port).addTag(eq(appId), eq(employerId), eq("Top Pick"), any());
        useCase.addEmployerTag(employerId, appId, "Strong Java");
        useCase.removeEmployerTag(employerId, appId, "Strong Java");
        useCase.removeEmployerTag(employerId, appId, null);

        assertThrows(DomainException.class, () -> useCase.addEmployerTag(employerId, appId, null));
        assertThrows(DomainException.class, () -> useCase.addEmployerTag(employerId, appId, "   "));
        assertThrows(DomainException.class, () -> useCase.addEmployerTag(employerId, appId, "x".repeat(41)));
        when(port.listTags(appId)).thenReturn(List.of("1", "2", "3", "4", "5", "6", "7", "8", "9", "10"));
        assertThrows(ConflictException.class, () -> useCase.addEmployerTag(employerId, appId, "11"));
        assertThrows(ResourceNotFoundException.class, () -> useCase.listEmployerTags(UUID.randomUUID(), appId));

        when(port.getCandidateNote(appId)).thenReturn(Optional.of("Prepare system design"));
        assertEquals("Prepare system design", useCase.getCandidateNote(candidateId, appId));
        assertEquals("Updated", useCase.saveCandidateNote(candidateId, appId, "  Updated  "));
        assertEquals("", useCase.saveCandidateNote(candidateId, appId, null));
        assertThrows(DomainException.class, () -> useCase.saveCandidateNote(candidateId, appId, "n".repeat(2001)));
        assertThrows(ResourceNotFoundException.class, () -> useCase.getCandidateNote(UUID.randomUUID(), appId));
    }
}
