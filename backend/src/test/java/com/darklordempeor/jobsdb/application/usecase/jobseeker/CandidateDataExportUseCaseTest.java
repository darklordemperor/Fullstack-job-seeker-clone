package com.darklordempeor.jobsdb.application.usecase.jobseeker;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.CandidateDataExportModels.CandidateDataExport;
import com.darklordempeor.jobsdb.application.port.CandidateDataExportPort;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class CandidateDataExportUseCaseTest {
    @Test
    void delegatesExportToPort() {
        CandidateDataExportPort port = mock(CandidateDataExportPort.class);
        UUID id = UUID.randomUUID();
        CandidateDataExport expected = new CandidateDataExport(id, Instant.now(), Map.of("fullName", "Ada"), Map.of(), List.of(), List.of());
        when(port.exportForCandidate(id)).thenReturn(expected);
        assertThat(new CandidateDataExportUseCase(port).export(id)).isEqualTo(expected);
    }
}
