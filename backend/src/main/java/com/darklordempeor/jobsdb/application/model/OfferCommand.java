package com.darklordempeor.jobsdb.application.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record OfferCommand(
        BigDecimal salaryAmount,
        String currency,
        LocalDate startDate,
        Instant expiresAt,
        String terms) {
}
