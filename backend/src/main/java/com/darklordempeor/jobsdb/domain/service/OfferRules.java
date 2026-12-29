package com.darklordempeor.jobsdb.domain.service;

import com.darklordempeor.jobsdb.domain.exception.ConflictException;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.model.ApplicationStatus;
import com.darklordempeor.jobsdb.domain.model.JobOffer;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Locale;

public final class OfferRules {
    public static final int MAX_TERMS_LENGTH = 4000;
    public static final int MAX_NOTE_LENGTH = 1000;

    private OfferRules() {}

    public static String normalizeCurrency(String currency) {
        if (currency == null || currency.isBlank()) {
            throw new DomainException("Offer currency is required");
        }
        String normalized = currency.trim().toUpperCase(Locale.ROOT);
        if (normalized.length() < 3 || normalized.length() > 8 || !normalized.matches("[A-Z]{3,8}")) {
            throw new DomainException("Offer currency must be a 3 to 8 letter code");
        }
        return normalized;
    }

    public static void validateCreate(BigDecimal salaryAmount, LocalDate startDate, Instant expiresAt, String terms, Instant now) {
        if (salaryAmount == null || salaryAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new DomainException("Offer salary amount must be greater than zero");
        }
        if (startDate == null) {
            throw new DomainException("Offer start date is required");
        }
        if (expiresAt == null || !expiresAt.isAfter(now)) {
            throw new DomainException("Offer expiration must be in the future");
        }
        if (terms != null && terms.length() > MAX_TERMS_LENGTH) {
            throw new DomainException("Offer terms exceed maximum length");
        }
    }

    public static void requireOfferableApplication(ApplicationStatus status) {
        if (status != ApplicationStatus.REVIEWING) {
            throw new ConflictException("Offers can only be sent for applications in REVIEWING status");
        }
    }

    public static void requirePending(JobOffer offer) {
        if (offer.status() != JobOffer.Status.PENDING) {
            throw new ConflictException("Offer is no longer pending");
        }
    }

    public static String normalizeNote(String note) {
        if (note == null || note.isBlank()) {
            return null;
        }
        String trimmed = note.trim();
        if (trimmed.length() > MAX_NOTE_LENGTH) {
            throw new DomainException("Response note exceeds maximum length");
        }
        return trimmed;
    }
}
