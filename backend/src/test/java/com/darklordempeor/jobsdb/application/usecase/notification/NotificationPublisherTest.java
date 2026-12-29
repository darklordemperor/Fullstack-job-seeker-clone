package com.darklordempeor.jobsdb.application.usecase.notification;

import com.darklordempeor.jobsdb.application.port.NotificationPort;
import com.darklordempeor.jobsdb.application.model.HiringModels.ApplicationView;
import com.darklordempeor.jobsdb.domain.model.*;
import com.darklordempeor.jobsdb.domain.model.Notification.Kind;
import java.util.*;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import static org.mockito.Mockito.*;
import static org.assertj.core.api.Assertions.*;

class NotificationPublisherTest {
    final NotificationPort port=mock(NotificationPort.class);
    final NotificationPublisher publisher=new NotificationPublisher(port);
    final UUID employer=UUID.randomUUID(), candidate=UUID.randomUUID(), application=UUID.randomUUID(), jobId=UUID.randomUUID(), id=UUID.randomUUID();
    @Test void messageNotificationsContainOnlyGenericTextAndParticipantDestinations() {
        var context=new com.darklordempeor.jobsdb.application.model.MessagingModels.Context(application,jobId,candidate,employer,ApplicationStatus.SUBMITTED,true,true);
        var message=new ApplicationMessage(id,1,ApplicationMessage.Sender.CANDIDATE,"Private message body",Instant.now());
        publisher.message(context,message,employer);publisher.message(context,message,candidate);
        verify(port).publish(argThat(n->n.kind()==Kind.APPLICATION_MESSAGE && n.recipientId().equals(employer) && n.eventKey().equals("message:"+id) && n.href().equals("/employer/messages?applicationId="+application) && !n.message().contains(message.body())));
        verify(port).publish(argThat(n->n.kind()==Kind.APPLICATION_MESSAGE && n.recipientId().equals(candidate) && n.href().equals("/job-seeker/messages?applicationId="+application)));
    }
    @Test void applicationEventsTargetOppositePartyWithoutPrivateFields() {
        var job=new Job(jobId,employer,"Engineer","Description","Bangkok",1,2,"THB",JobStatus.ACTIVE,Instant.now());
        publisher.submitted(new JobApplication(application,jobId,candidate,ApplicationStatus.SUBMITTED,Instant.now()),job);
        verify(port).publish(argThat(n->n.recipientId().equals(employer) && n.kind()==Kind.NEW_APPLICATION && n.href().contains("applicationId="+application) && n.eventKey().equals("application:"+application+":submitted")));
        publisher.statusChanged(new ApplicationView(application,jobId,candidate,ApplicationStatus.REVIEWING,Instant.now(),"Engineer","Company","Private name","private@example.com"));
        verify(port).publish(argThat(n->n.recipientId().equals(candidate) && n.kind()==Kind.APPLICATION_STATUS && n.message().contains("REVIEWING") && !n.message().contains("private@example.com") && n.href().startsWith("/job-seeker/")));
        publisher.withdrawn(new ApplicationView(application,jobId,candidate,ApplicationStatus.WITHDRAWN,Instant.now(),"Engineer","Company","Private name","private@example.com"),employer);
        verify(port).publish(argThat(n->n.recipientId().equals(employer) && n.eventKey().endsWith(":withdrawn") && n.href().startsWith("/employer/") && !n.message().contains("private@example.com")));
    }
    @Test void everyInterviewEventUsesStableVersionKeyAndCorrectDestination() {
        var value=new Interview(id,application,employer,candidate,Interview.Status.PROPOSED,Interview.Mode.IN_PERSON,"Private location","UTC",List.of(),null,4,Instant.now(),Instant.now());
        for (var kind:Kind.values()) {
            if (!kind.name().startsWith("INTERVIEW_")) continue;
            publisher.interview(value,kind,candidate);
            verify(port).publish(argThat(n->n.kind()==kind && n.recipientId().equals(candidate) && n.href().equals("/job-seeker/interviews?interviewId="+id) && n.eventKey().equals("interview:"+id+":4") && !n.message().contains("Private location")));
        }
        publisher.interview(value,Kind.INTERVIEW_CONFIRMED,employer);
        verify(port).publish(argThat(n->n.recipientId().equals(employer) && n.href().startsWith("/employer/")));
        assertThatThrownBy(()->publisher.interview(value,Kind.NEW_APPLICATION,candidate)).isInstanceOf(IllegalArgumentException.class);
    }
}
