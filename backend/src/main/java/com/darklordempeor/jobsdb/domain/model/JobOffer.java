package com.darklordempeor.jobsdb.domain.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record JobOffer(
        UUID id,
        UUID applicationId,
        BigDecimal salaryAmount,
        String currency,
        LocalDate startDate,
        Instant expiresAt,
        String terms,
        Status status,
        String candidateNote,
        Instant createdAt,
        Instant respondedAt) {

    public enum Status {
        PENDING,
        ACCEPTED,
        DECLINED,
        WITHDRAWN,
        EXPIRED
    }
}
