package com.darklordempeor.jobsdb.application.usecase.messaging;

import com.darklordempeor.jobsdb.application.model.MessagingModels.*;
import com.darklordempeor.jobsdb.application.port.MessagingPort;
import com.darklordempeor.jobsdb.application.usecase.notification.NotificationPublisher;
import com.darklordempeor.jobsdb.domain.model.*;
import com.darklordempeor.jobsdb.domain.exception.*;
import java.time.Instant;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class MessagingUseCaseTest {
    final MessagingPort port=mock(MessagingPort.class);final NotificationPublisher notifications=mock(NotificationPublisher.class);final MessagingUseCase useCase=new MessagingUseCase(port,notifications);
    final UUID application=UUID.randomUUID(),candidate=UUID.randomUUID(),employer=UUID.randomUUID(),key=UUID.randomUUID();
    final Context context=new Context(application,UUID.randomUUID(),candidate,employer,ApplicationStatus.SUBMITTED,true,true);
    final ApplicationMessage message=new ApplicationMessage(UUID.randomUUID(),1,ApplicationMessage.Sender.CANDIDATE,"Hello",Instant.now());
    @Test void sendsOneTransactionalNotificationAndRetriesReturnTheOriginalMessage() {
        when(port.context(application,true)).thenReturn(context);when(port.insert(application,candidate,ApplicationMessage.Sender.CANDIDATE,key,"Hello")).thenReturn(message);
        assertThat(useCase.send(candidate,false,application,new Send(key," Hello "))).isSameAs(message);verify(notifications).message(context,message,employer);
        when(port.existing(application,candidate,key)).thenReturn(Optional.of(message));assertThat(useCase.send(candidate,false,application,new Send(key,"Hello"))).isSameAs(message);
        assertThatThrownBy(()->useCase.send(candidate,false,application,new Send(key,"Other"))).isInstanceOf(ConflictException.class);verifyNoMoreInteractions(notifications);
    }
    @Test void validatesParticipantCommandsAndReadOnlyStateBeforeWriting() {
        when(port.context(application,true)).thenReturn(context);
        assertThatThrownBy(()->useCase.send(UUID.randomUUID(),false,application,new Send(key,"Hello"))).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(()->useCase.send(candidate,false,application,null)).isInstanceOf(DomainException.class);
        assertThatThrownBy(()->useCase.send(candidate,false,application,new Send(null,"Hello"))).isInstanceOf(DomainException.class);
        assertThatThrownBy(()->useCase.send(candidate,false,application,new Send(key,""))).isInstanceOf(DomainException.class);
        when(port.context(application,true)).thenReturn(new Context(application,context.jobId(),candidate,employer,ApplicationStatus.WITHDRAWN,true,true));
        assertThatThrownBy(()->useCase.send(candidate,false,application,new Send(key,"Hello"))).isInstanceOf(ConflictException.class);verifyNoInteractions(notifications);
    }
    @Test void employerSendsToCandidateAndPaginationIsBoundedForBothViews() {
        when(port.context(application,true)).thenReturn(context);when(port.insert(application,employer,ApplicationMessage.Sender.EMPLOYER,key,"Hello")).thenReturn(message);
        useCase.send(employer,true,application,new Send(key,"Hello"));verify(notifications).message(context,message,candidate);
        useCase.inbox(candidate,false,-1,100);verify(port).inbox(candidate,false,0,20);useCase.inbox(employer,true,0,0);verify(port).inbox(employer,true,0,1);
        when(port.context(application,false)).thenReturn(context);useCase.conversation(candidate,false,application,-1,100);verify(port).conversation(candidate,false,application,0,50);useCase.conversation(employer,true,application,0,0);verify(port).conversation(employer,true,application,0,1);
    }
    @Test void monotonicReadRequestsCannotPreReadFutureMessages() {
        when(port.context(application,true)).thenReturn(context);when(port.latestSequence(application)).thenReturn(3L);
        assertThatThrownBy(()->useCase.markRead(candidate,false,application,-1)).isInstanceOf(DomainException.class);assertThatThrownBy(()->useCase.markRead(candidate,false,application,4)).isInstanceOf(DomainException.class);
        useCase.markRead(candidate,false,application,2);verify(port).markRead(application,candidate,2);verify(port).conversation(candidate,false,application,0,20);
    }
}
