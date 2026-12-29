package com.darklordempeor.jobsdb.application.model;

import java.time.Instant;
import java.util.UUID;

public final class AccountModels {
    private AccountModels() {}
    public enum Purpose { VERIFY_EMAIL, RESET_PASSWORD }
    public record Status(String email, boolean verified, String deliveryState) {}
    public record Action(UUID userId, Purpose purpose, Instant expiresAt) {}
    public record Mail(UUID id, UUID leaseId, String recipient, String subject, String body, int attempts,String purpose) {
        public Mail(UUID id,UUID leaseId,String recipient,String subject,String body,int attempts) {this(id,leaseId,recipient,subject,body,attempts,"");}
    }
}
