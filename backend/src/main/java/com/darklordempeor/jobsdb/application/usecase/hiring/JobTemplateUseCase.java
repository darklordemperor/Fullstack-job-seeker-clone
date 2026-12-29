package com.darklordempeor.jobsdb.application.usecase.hiring;

import com.darklordempeor.jobsdb.application.model.JobTemplateModels.CreateJobTemplateCommand;
import com.darklordempeor.jobsdb.application.model.JobTemplateModels.JobTemplateView;
import com.darklordempeor.jobsdb.application.port.JobTemplatePort;
import com.darklordempeor.jobsdb.domain.exception.ConflictException;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class JobTemplateUseCase {
    public static final int MAX_TEMPLATES = 25;
    private final JobTemplatePort port;

    public JobTemplateUseCase(JobTemplatePort port) {
        this.port = port;
    }

    @Transactional(readOnly = true)
    public List<JobTemplateView> list(UUID employerId) {
        return port.listByEmployer(employerId);
    }

    public JobTemplateView create(UUID employerId, CreateJobTemplateCommand cmd) {
        if (cmd == null || cmd.name() == null || cmd.name().isBlank()) {
            throw new DomainException("Template name is required");
        }
        if (cmd.title() == null || cmd.title().isBlank()) {
            throw new DomainException("Job title is required");
        }
        if (cmd.description() == null || cmd.description().isBlank()) {
            throw new DomainException("Job description is required");
        }
        if (port.countByEmployer(employerId) >= MAX_TEMPLATES) {
            throw new ConflictException("At most 25 job templates are allowed per employer");
        }
        String currency = (cmd.salaryCurrency() == null || cmd.salaryCurrency().isBlank())
                ? "THB"
                : cmd.salaryCurrency().trim().toUpperCase(Locale.ROOT);
        JobTemplateView template = new JobTemplateView(
                UUID.randomUUID(),
                employerId,
                cmd.name().trim(),
                cmd.title().trim(),
                cmd.description().trim(),
                cmd.location() == null || cmd.location().isBlank() ? null : cmd.location().trim(),
                cmd.salaryMin(),
                cmd.salaryMax(),
                currency,
                cmd.employmentType(),
                cmd.workMode(),
                Instant.now());
        return port.save(template);
    }

    public void delete(UUID employerId, UUID templateId) {
        if (!port.deleteByEmployer(employerId, templateId)) {
            throw new ResourceNotFoundException("Job template not found");
        }
    }
}
