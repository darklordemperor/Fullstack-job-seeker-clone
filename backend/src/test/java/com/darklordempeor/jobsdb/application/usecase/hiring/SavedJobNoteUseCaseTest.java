package com.darklordempeor.jobsdb.application.usecase.hiring;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.SavedJobNoteModels.SaveJobNoteCommand;
import com.darklordempeor.jobsdb.application.model.SavedJobNoteModels.SavedJobNoteView;
import com.darklordempeor.jobsdb.application.port.SavedJobNotePort;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class SavedJobNoteUseCaseTest {
    private final SavedJobNotePort port = mock(SavedJobNotePort.class);
    private final SavedJobNoteUseCase useCase = new SavedJobNoteUseCase(port);
    private final UUID candidateId = UUID.randomUUID();
    private final UUID jobId = UUID.randomUUID();

    @Test
    void listsSavesAndDeletesValidNotes() {
        when(port.listByCandidate(candidateId)).thenReturn(List.of());
        assertThat(useCase.list(candidateId)).isEmpty();

        when(port.upsert(eq(candidateId), eq(jobId), eq("HIGH"), eq("Great team"), any()))
                .thenReturn(new SavedJobNoteView(jobId, "HIGH", "Great team", Instant.now()));
        SavedJobNoteView saved = useCase.save(candidateId, jobId, new SaveJobNoteCommand(" high ", " Great team "));
        assertThat(saved.priority()).isEqualTo("HIGH");

        when(port.upsert(eq(candidateId), eq(jobId), eq("MEDIUM"), eq(""), any()))
                .thenReturn(new SavedJobNoteView(jobId, "MEDIUM", "", Instant.now()));
        assertThat(useCase.save(candidateId, jobId, null).priority()).isEqualTo("MEDIUM");
        assertThat(useCase.save(candidateId, jobId, new SaveJobNoteCommand("   ", null)).note()).isEmpty();

        useCase.delete(candidateId, jobId);
        verify(port).delete(candidateId, jobId);
    }

    @Test
    void rejectsInvalidPriorityAndOverlongNote() {
        assertThatThrownBy(() -> useCase.save(candidateId, jobId, new SaveJobNoteCommand("URGENT", "ok")))
                .isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> useCase.save(candidateId, jobId, new SaveJobNoteCommand("LOW", "a".repeat(1001))))
                .isInstanceOf(DomainException.class);
    }
}
