package com.darklordempeor.jobsdb.application.usecase.jobseeker;

import com.darklordempeor.jobsdb.application.model.HiringModels.ApplicationView;
import com.darklordempeor.jobsdb.application.model.InterviewModels.Context;
import com.darklordempeor.jobsdb.application.port.*;
import com.darklordempeor.jobsdb.application.usecase.notification.NotificationPublisher;
import com.darklordempeor.jobsdb.domain.model.*;
import com.darklordempeor.jobsdb.domain.exception.*;
import java.time.Instant;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class WithdrawApplicationUseCaseTest {
    final ApplicationWorkflowPort applications = mock(ApplicationWorkflowPort.class);
    final InterviewPort interviews = mock(InterviewPort.class);
    final NotificationPublisher notifications = mock(NotificationPublisher.class);
    final WithdrawApplicationUseCase useCase = new WithdrawApplicationUseCase(applications, interviews, notifications);
    final UUID candidate=UUID.randomUUID(), employer=UUID.randomUUID(), id=UUID.randomUUID(), job=UUID.randomUUID();

    @Test void cancelsActiveInterviewsRetainsTheirSlotsAndNotifiesTheEmployer() {
        when(interviews.lockApplication(id)).thenReturn(new Context(id,employer,candidate,ApplicationStatus.REVIEWING));
        var slot=new Interview.Slot(UUID.randomUUID(),Instant.now(),Instant.now().plusSeconds(3600));
        var current=new Interview(UUID.randomUUID(),id,employer,candidate,Interview.Status.CONFIRMED,Interview.Mode.ONLINE,"Meeting","UTC",List.of(slot),slot.id(),2,Instant.now(),Instant.now());
        when(interviews.activeForApplication(id)).thenReturn(List.of(current));
        var updated=new ApplicationView(id,job,candidate,ApplicationStatus.WITHDRAWN,Instant.now(),"Engineer","Company","Candidate","private@example.com");
        when(applications.transition(id,candidate,ApplicationStatus.REVIEWING,ApplicationStatus.WITHDRAWN,null)).thenReturn(updated);
        assertThat(useCase.withdraw(candidate,id,ApplicationStatus.REVIEWING)).isEqualTo(updated);
        verify(interviews).save(argThat(value->value.status()==Interview.Status.CANCELLED && value.version()==3 && value.selectedSlotId()==null && value.slots().equals(current.slots())),eq(false));
        verify(notifications).interview(argThat(value->value.status()==Interview.Status.CANCELLED),eq(Notification.Kind.INTERVIEW_CANCELLED),eq(employer));
        verify(notifications).withdrawn(updated,employer);
    }

    @Test void submittedApplicationCanBeWithdrawnWithoutInterviews() {
        when(interviews.lockApplication(id)).thenReturn(new Context(id,employer,candidate,ApplicationStatus.SUBMITTED));
        when(interviews.activeForApplication(id)).thenReturn(List.of());
        useCase.withdraw(candidate,id,ApplicationStatus.SUBMITTED);
        verify(interviews,never()).save(any(),anyBoolean());
    }

    @Test void rejectsAnotherOwnerStaleExpectedStatusAndTerminalApplications() {
        when(interviews.lockApplication(id)).thenReturn(new Context(id,employer,candidate,ApplicationStatus.REVIEWING));
        assertThatThrownBy(()->useCase.withdraw(UUID.randomUUID(),id,ApplicationStatus.REVIEWING)).isInstanceOf(ForbiddenException.class);
        assertThatThrownBy(()->useCase.withdraw(candidate,id,ApplicationStatus.SUBMITTED)).isInstanceOf(ConflictException.class);
        for (var status:List.of(ApplicationStatus.HIRED,ApplicationStatus.REJECTED,ApplicationStatus.WITHDRAWN)) {
            when(interviews.lockApplication(id)).thenReturn(new Context(id,employer,candidate,status));
            assertThatThrownBy(()->useCase.withdraw(candidate,id,status)).isInstanceOf(ConflictException.class);
        }
        verifyNoInteractions(applications,notifications);
    }
}
