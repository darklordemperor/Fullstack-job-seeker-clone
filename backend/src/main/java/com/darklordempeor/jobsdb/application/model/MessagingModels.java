package com.darklordempeor.jobsdb.application.model;

import com.darklordempeor.jobsdb.domain.model.ApplicationMessage;
import com.darklordempeor.jobsdb.domain.model.ApplicationStatus;
import com.darklordempeor.jobsdb.domain.service.MessageRules;
import java.time.Instant;
import java.util.UUID;

public final class MessagingModels {
    private MessagingModels() {}
    public record Context(UUID applicationId,UUID jobId,UUID candidateId,UUID employerId,ApplicationStatus status,boolean candidateActive,boolean employerActive) {
        public boolean canSend() {return MessageRules.canSend(status,candidateActive,employerActive);}
    }
    public record Send(UUID clientMessageId,String body) {}
    public record Thread(UUID applicationId,UUID jobId,String jobTitle,String companyName,String candidateName,ApplicationStatus status,boolean canSend,long unreadCount,long readThroughSequence,Instant lastMessageAt) {}
    public record Inbox(HiringModels.Page<Thread> threads,long unreadCount) {}
    public record Conversation(Thread thread,HiringModels.Page<ApplicationMessage> messages) {}
}
