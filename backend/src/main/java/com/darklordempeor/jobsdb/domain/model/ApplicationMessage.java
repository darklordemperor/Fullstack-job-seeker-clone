package com.darklordempeor.jobsdb.domain.model;

import java.time.Instant;
import java.util.UUID;

/** Participant-facing message; sender identifiers and retry keys remain private. */
public record ApplicationMessage(UUID id,long sequence,Sender sender,String body,Instant createdAt) {
    public enum Sender { CANDIDATE, EMPLOYER }
}
