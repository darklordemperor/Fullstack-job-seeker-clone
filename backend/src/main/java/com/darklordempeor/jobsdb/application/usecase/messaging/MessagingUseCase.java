package com.darklordempeor.jobsdb.application.usecase.messaging;

import com.darklordempeor.jobsdb.application.model.MessagingModels.*;
import com.darklordempeor.jobsdb.application.port.MessagingPort;
import com.darklordempeor.jobsdb.application.usecase.notification.NotificationPublisher;
import com.darklordempeor.jobsdb.domain.model.ApplicationMessage;
import com.darklordempeor.jobsdb.domain.service.MessageRules;
import com.darklordempeor.jobsdb.domain.exception.*;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;

@Service
@Transactional(readOnly=true,isolation=Isolation.REPEATABLE_READ)
public class MessagingUseCase {
    private final MessagingPort messages;
    private final NotificationPublisher notifications;
    public MessagingUseCase(MessagingPort messages,NotificationPublisher notifications) {this.messages=messages;this.notifications=notifications;}
    public Inbox inbox(UUID user,boolean employer,int page,int size) {return messages.inbox(user,employer,Math.max(0,page),Math.max(1,Math.min(20,size)));}
    public Conversation conversation(UUID user,boolean employer,UUID application,int page,int size) {
        participant(user,employer,messages.context(application,false));
        return messages.conversation(user,employer,application,Math.max(0,page),Math.max(1,Math.min(50,size)));
    }
    @Transactional
    public ApplicationMessage send(UUID user,boolean employer,UUID application,Send command) {
        var context=messages.context(application,true);participant(user,employer,context);
        if(command==null||command.clientMessageId()==null)throw new DomainException("A client message ID is required");
        String body=MessageRules.body(command.body());
        var existing=messages.existing(application,user,command.clientMessageId());
        if(existing.isPresent()){
            if(!existing.get().body().equals(body))throw new ConflictException("This message ID was already used with different content");
            return existing.get();
        }
        if(!context.canSend())throw new ConflictException("This conversation is read-only");
        var message=messages.insert(application,user,employer?ApplicationMessage.Sender.EMPLOYER:ApplicationMessage.Sender.CANDIDATE,command.clientMessageId(),body);
        notifications.message(context,message,employer?context.candidateId():context.employerId());
        return message;
    }
    @Transactional
    public Conversation markRead(UUID user,boolean employer,UUID application,long throughSequence) {
        participant(user,employer,messages.context(application,true));
        if(throughSequence<0||throughSequence>messages.latestSequence(application))throw new DomainException("Read position must refer to an existing message sequence");
        messages.markRead(application,user,throughSequence);
        return messages.conversation(user,employer,application,0,20);
    }
    private void participant(UUID user,boolean employer,Context context) {
        if(!user.equals(employer?context.employerId():context.candidateId()))throw new ResourceNotFoundException("Conversation is unavailable");
    }
}
