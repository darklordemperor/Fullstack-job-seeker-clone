package com.darklordempeor.jobsdb.application.usecase.jobseeker;

import com.darklordempeor.jobsdb.application.model.HiringModels.ApplicationView;
import com.darklordempeor.jobsdb.application.port.ApplicationWorkflowPort;
import com.darklordempeor.jobsdb.application.port.InterviewPort;
import com.darklordempeor.jobsdb.application.usecase.notification.NotificationPublisher;
import com.darklordempeor.jobsdb.domain.exception.ConflictException;
import com.darklordempeor.jobsdb.domain.exception.ForbiddenException;
import com.darklordempeor.jobsdb.domain.model.*;
import com.darklordempeor.jobsdb.domain.service.ApplicationTransitions;
import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class WithdrawApplicationUseCase {
    private final ApplicationWorkflowPort applications;
    private final InterviewPort interviews;
    private final NotificationPublisher notifications;

    public WithdrawApplicationUseCase(ApplicationWorkflowPort applications, InterviewPort interviews, NotificationPublisher notifications) {
        this.applications = applications; this.interviews = interviews; this.notifications = notifications;
    }

    public ApplicationView withdraw(UUID candidate, UUID id, ApplicationStatus expected) {
        // Interview lifecycle and scorecards take this same application lock first.
        var context = interviews.lockApplication(id);
        if (!candidate.equals(context.candidateId())) throw new ForbiddenException("This application belongs to another job seeker");
        if (context.status() != expected) throw new ConflictException("Application changed; reload before withdrawing");
        ApplicationTransitions.requireWithdrawable(context.status());
        var result = applications.transition(id, candidate, expected, ApplicationStatus.WITHDRAWN, null);
        for (var current : interviews.activeForApplication(id)) {
            var cancelled = new Interview(current.id(), current.applicationId(), current.employerId(), current.candidateId(),
                Interview.Status.CANCELLED, current.mode(), current.location(), current.timezone(), current.slots(), null,
                current.version() + 1, current.createdAt(), Instant.now());
            interviews.save(cancelled, false);
            notifications.interview(cancelled, Notification.Kind.INTERVIEW_CANCELLED, context.employerId());
        }
        notifications.withdrawn(result, context.employerId());
        return result;
    }
}
