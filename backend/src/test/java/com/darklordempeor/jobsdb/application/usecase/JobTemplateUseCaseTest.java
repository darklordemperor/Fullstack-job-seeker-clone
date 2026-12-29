package com.darklordempeor.jobsdb.application.usecase.hiring;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.JobTemplateModels.CreateJobTemplateCommand;
import com.darklordempeor.jobsdb.application.model.JobTemplateModels.JobTemplateView;
import com.darklordempeor.jobsdb.application.port.JobTemplatePort;
import com.darklordempeor.jobsdb.domain.exception.ConflictException;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JobTemplateUseCaseTest {
    private final JobTemplatePort port = mock(JobTemplatePort.class);
    private final JobTemplateUseCase useCase = new JobTemplateUseCase(port);
    private final UUID employerId = UUID.randomUUID();

    @Test
    void listsAndCreatesTemplateWithDefaultsAndTrimming() {
        when(port.listByEmployer(employerId)).thenReturn(List.of());
        assertThat(useCase.list(employerId)).isEmpty();

        when(port.countByEmployer(employerId)).thenReturn(0L);
        when(port.save(any())).thenAnswer(inv -> inv.getArgument(0));

        JobTemplateView created = useCase.create(employerId, new CreateJobTemplateCommand(
                " Backend Standard ", " Senior Java Dev ", " Build APIs ", "  ",
                BigDecimal.valueOf(80000), BigDecimal.valueOf(120000), null, "FULL_TIME", "HYBRID"));

        assertThat(created.name()).isEqualTo("Backend Standard");
        assertThat(created.location()).isNull();
        assertThat(created.salaryCurrency()).isEqualTo("THB");

        JobTemplateView usd = useCase.create(employerId, new CreateJobTemplateCommand(
                "US Role", "Staff Dev", "Desc", "Bangkok", null, null, "usd", null, null));
        assertThat(usd.location()).isEqualTo("Bangkok");
        assertThat(usd.salaryCurrency()).isEqualTo("USD");

        JobTemplateView blankCurr = useCase.create(employerId, new CreateJobTemplateCommand(
                "No Loc", "Staff Dev", "Desc", null, null, null, "   ", null, null));
        assertThat(blankCurr.location()).isNull();
        assertThat(blankCurr.salaryCurrency()).isEqualTo("THB");
    }

    @Test
    void validatesRequiredFieldsAndMaxTemplateLimit() {
        assertThatThrownBy(() -> useCase.create(employerId, null)).isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> useCase.create(employerId, new CreateJobTemplateCommand(null, "T", "D", null, null, null, null, null, null))).isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> useCase.create(employerId, new CreateJobTemplateCommand(" ", "T", "D", null, null, null, null, null, null))).isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> useCase.create(employerId, new CreateJobTemplateCommand("N", null, "D", null, null, null, null, null, null))).isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> useCase.create(employerId, new CreateJobTemplateCommand("N", " ", "D", null, null, null, null, null, null))).isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> useCase.create(employerId, new CreateJobTemplateCommand("N", "T", null, null, null, null, null, null, null))).isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> useCase.create(employerId, new CreateJobTemplateCommand("N", "T", " ", null, null, null, null, null, null))).isInstanceOf(DomainException.class);

        when(port.countByEmployer(employerId)).thenReturn(25L);
        assertThatThrownBy(() -> useCase.create(employerId, new CreateJobTemplateCommand("N", "T", "D", null, null, null, " ", null, null)))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void deletesOwnedTemplateOrThrowsNotFound() {
        UUID templateId = UUID.randomUUID();
        when(port.deleteByEmployer(employerId, templateId)).thenReturn(true);
        useCase.delete(employerId, templateId);
        verify(port).deleteByEmployer(employerId, templateId);

        when(port.deleteByEmployer(employerId, templateId)).thenReturn(false);
        assertThatThrownBy(() -> useCase.delete(employerId, templateId))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
