package com.darklordempeor.jobsdb.application.usecase.hiring;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.CandidateLinksModels.CandidateLinksView;
import com.darklordempeor.jobsdb.application.model.CandidateLinksModels.UpdateCandidateLinksCommand;
import com.darklordempeor.jobsdb.application.port.CandidateLinksPort;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class CandidateLinksUseCaseTest {
    private final CandidateLinksPort port = mock(CandidateLinksPort.class);
    private final CandidateLinksUseCase useCase = new CandidateLinksUseCase(port);
    private final UUID candidateId = UUID.randomUUID();

    @Test
    void returnsEmptyViewWhenNoLinksExist() {
        when(port.findByCandidateId(candidateId)).thenReturn(Optional.empty());
        CandidateLinksView view = useCase.get(candidateId);
        assertThat(view.portfolioUrl()).isNull();
        assertThat(view.githubUrl()).isNull();
        assertThat(view.linkedinUrl()).isNull();
    }

    @Test
    void returnsExistingViewWhenPresent() {
        CandidateLinksView existing = new CandidateLinksView("https://me.dev", "https://github.com/me", "http://linkedin.com/in/me", Instant.now());
        when(port.findByCandidateId(candidateId)).thenReturn(Optional.of(existing));
        assertThat(useCase.get(candidateId)).isEqualTo(existing);
    }

    @Test
    void updatesAndNormalizesValidLinks() {
        Instant now = Instant.now();
        when(port.upsert(eq(candidateId), eq("https://me.dev"), eq("http://github.com/me"), eq(null), any()))
                .thenReturn(new CandidateLinksView("https://me.dev", "http://github.com/me", null, now));

        CandidateLinksView saved = useCase.update(candidateId, new UpdateCandidateLinksCommand("  https://me.dev  ", "http://github.com/me", "   "));
        assertThat(saved.portfolioUrl()).isEqualTo("https://me.dev");
        assertThat(saved.linkedinUrl()).isNull();
    }

    @Test
    void handlesNullCommand() {
        when(port.upsert(eq(candidateId), eq(null), eq(null), eq(null), any()))
                .thenReturn(new CandidateLinksView(null, null, null, Instant.now()));
        assertThat(useCase.update(candidateId, null).portfolioUrl()).isNull();
    }

    @Test
    void rejectsNonHttpUrlsAndOverlongUrls() {
        assertThatThrownBy(() -> useCase.update(candidateId, new UpdateCandidateLinksCommand("javascript:alert(1)", null, null)))
                .isInstanceOf(DomainException.class)
                .hasMessageContaining("http:// or https://");

        String tooLong = "https://example.com/" + "a".repeat(500);
        assertThatThrownBy(() -> useCase.update(candidateId, new UpdateCandidateLinksCommand(null, tooLong, null)))
                .isInstanceOf(DomainException.class)
                .hasMessageContaining("500");
    }

    @Test
    void returnsLinksForOwningEmployerAndRejectsNonOwner() {
        UUID employerId = UUID.randomUUID();
        UUID appId = UUID.randomUUID();
        when(port.findCandidateIdIfEmployerOwnsApplication(employerId, appId)).thenReturn(Optional.of(candidateId));
        when(port.findByCandidateId(candidateId)).thenReturn(Optional.of(
                new CandidateLinksView("https://me.dev", null, null, Instant.now())));
        assertThat(useCase.getForEmployerApplication(employerId, appId).portfolioUrl()).isEqualTo("https://me.dev");

        when(port.findCandidateIdIfEmployerOwnsApplication(employerId, appId)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> useCase.getForEmployerApplication(employerId, appId))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
