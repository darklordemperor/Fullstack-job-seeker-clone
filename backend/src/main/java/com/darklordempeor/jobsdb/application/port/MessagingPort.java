package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.MessagingModels.*;
import com.darklordempeor.jobsdb.domain.model.ApplicationMessage;
import java.util.Optional;
import java.util.UUID;

public interface MessagingPort {
    Context context(UUID application,boolean lock);
    Inbox inbox(UUID user,boolean employer,int page,int size);
    Conversation conversation(UUID user,boolean employer,UUID application,int page,int size);
    Optional<ApplicationMessage> existing(UUID application,UUID sender,UUID clientMessageId);
    ApplicationMessage insert(UUID application,UUID sender,ApplicationMessage.Sender role,UUID clientMessageId,String body);
    long latestSequence(UUID application);
    void markRead(UUID application,UUID user,long throughSequence);
}
