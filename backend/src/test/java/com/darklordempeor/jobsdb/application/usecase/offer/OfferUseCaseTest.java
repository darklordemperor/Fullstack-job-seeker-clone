package com.darklordempeor.jobsdb.application.usecase.offer;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.OfferCommand;
import com.darklordempeor.jobsdb.application.port.OfferPort;
import com.darklordempeor.jobsdb.application.usecase.notification.NotificationPublisher;
import com.darklordempeor.jobsdb.domain.exception.ConflictException;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import com.darklordempeor.jobsdb.domain.model.ApplicationStatus;
import com.darklordempeor.jobsdb.domain.model.JobOffer;
import com.darklordempeor.jobsdb.domain.service.OfferRules;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class OfferUseCaseTest {
    private static final Instant NOW = Instant.parse("2026-12-29T00:00:00Z");

    @Test
    void createsListsWithdrawsRespondsAndHandlesExpiry() {
        OfferPort port = mock(OfferPort.class);
        NotificationPublisher notifications = mock(NotificationPublisher.class);
        OfferUseCase useCase = new OfferUseCase(port, notifications, Clock.fixed(NOW, ZoneOffset.UTC));
        // Exercise @Autowired 2-arg constructor
        new OfferUseCase(port, notifications);

        UUID employerId = UUID.randomUUID();
        UUID candidateId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();
        UUID appId = UUID.randomUUID();

        when(port.lockApplication(appId)).thenReturn(Optional.of(
                new OfferPort.ApplicationContext(appId, jobId, "Senior Engineer", employerId, candidateId, ApplicationStatus.REVIEWING)));
        when(port.hasPendingOffer(appId)).thenReturn(false);
        when(port.create(any(), eq(employerId), eq(candidateId))).thenAnswer(inv -> inv.getArgument(0));

        JobOffer created = useCase.createOffer(employerId, appId, new OfferCommand(
                new BigDecimal("120000"), "thb", LocalDate.of(2027, 2, 1), NOW.plusSeconds(86400), "  Hybrid 3 days  "));
        assertEquals("THB", created.currency());
        assertEquals("Hybrid 3 days", created.terms());
        assertEquals(JobOffer.Status.PENDING, created.status());
        verify(notifications).offerSent(candidateId, appId, created.id(), "Senior Engineer");

        // Blank/null terms path
        JobOffer noTerms = useCase.createOffer(employerId, appId, new OfferCommand(
                new BigDecimal("100000"), "USD", LocalDate.of(2027, 2, 1), NOW.plusSeconds(86400), "   "));
        assertNull(noTerms.terms());
        JobOffer nullTerms = useCase.createOffer(employerId, appId, new OfferCommand(
                new BigDecimal("100000"), "USD", LocalDate.of(2027, 2, 1), NOW.plusSeconds(86400), null));
        assertNull(nullTerms.terms());

        // List for employer & candidate
        when(port.listByApplication(appId)).thenReturn(List.of(created));
        assertEquals(1, useCase.listForEmployer(employerId, appId).size());
        assertEquals(1, useCase.listForCandidate(candidateId, appId).size());
        assertThrows(ResourceNotFoundException.class, () -> useCase.listForEmployer(UUID.randomUUID(), appId));
        assertThrows(ResourceNotFoundException.class, () -> useCase.listForCandidate(UUID.randomUUID(), appId));
        assertThrows(ResourceNotFoundException.class, () -> useCase.createOffer(UUID.randomUUID(), appId, new OfferCommand(
                new BigDecimal("100000"), "USD", LocalDate.of(2027, 2, 1), NOW.plusSeconds(86400), null)));

        // Accept & Decline
        when(port.findOffer(created.id())).thenReturn(Optional.of(
                new OfferPort.StoredOffer(created, employerId, candidateId, jobId, "Senior Engineer")));
        when(port.updateStatus(eq(created.id()), eq(JobOffer.Status.ACCEPTED), eq("Excited to join"), eq(NOW)))
                .thenReturn(new JobOffer(created.id(), appId, created.salaryAmount(), created.currency(),
                        created.startDate(), created.expiresAt(), created.terms(), JobOffer.Status.ACCEPTED,
                        "Excited to join", created.createdAt(), NOW));

        JobOffer accepted = useCase.respondToOffer(candidateId, created.id(), true, "  Excited to join  ");
        assertEquals(JobOffer.Status.ACCEPTED, accepted.status());
        verify(notifications).offerResponded(employerId, jobId, appId, created.id(), "Senior Engineer", true);

        when(port.updateStatus(eq(created.id()), eq(JobOffer.Status.DECLINED), eq(null), eq(NOW)))
                .thenReturn(new JobOffer(created.id(), appId, created.salaryAmount(), created.currency(),
                        created.startDate(), created.expiresAt(), created.terms(), JobOffer.Status.DECLINED,
                        null, created.createdAt(), NOW));
        JobOffer declined = useCase.respondToOffer(candidateId, created.id(), false, "   ");
        assertEquals(JobOffer.Status.DECLINED, declined.status());
        assertThrows(ResourceNotFoundException.class, () -> useCase.respondToOffer(UUID.randomUUID(), created.id(), true, null));

        // Withdraw
        when(port.updateStatus(eq(created.id()), eq(JobOffer.Status.WITHDRAWN), eq(null), eq(NOW)))
                .thenReturn(new JobOffer(created.id(), appId, created.salaryAmount(), created.currency(),
                        created.startDate(), created.expiresAt(), created.terms(), JobOffer.Status.WITHDRAWN,
                        null, created.createdAt(), NOW));
        JobOffer withdrawn = useCase.withdrawOffer(employerId, created.id());
        assertEquals(JobOffer.Status.WITHDRAWN, withdrawn.status());
        verify(notifications).offerWithdrawn(candidateId, appId, created.id(), "Senior Engineer");
        assertThrows(ResourceNotFoundException.class, () -> useCase.withdrawOffer(UUID.randomUUID(), created.id()));

        // Expired offer on respond
        JobOffer expiredOffer = new JobOffer(UUID.randomUUID(), appId, new BigDecimal("100000"), "THB",
                LocalDate.of(2027, 2, 1), NOW.minusSeconds(10), null, JobOffer.Status.PENDING, null, NOW.minusSeconds(100), null);
        when(port.findOffer(expiredOffer.id())).thenReturn(Optional.of(
                new OfferPort.StoredOffer(expiredOffer, employerId, candidateId, jobId, "Senior Engineer")));
        assertThrows(ConflictException.class, () -> useCase.respondToOffer(candidateId, expiredOffer.id(), true, null));
        verify(port).updateStatus(expiredOffer.id(), JobOffer.Status.EXPIRED, null, NOW);

        // Duplicate pending conflict
        when(port.hasPendingOffer(appId)).thenReturn(true);
        assertThrows(ConflictException.class, () -> useCase.createOffer(employerId, appId, new OfferCommand(
                new BigDecimal("120000"), "THB", LocalDate.of(2027, 2, 1), NOW.plusSeconds(86400), null)));
    }

    @Test
    void validatesOfferRulesBranches() {
        assertThrows(DomainException.class, () -> OfferRules.normalizeCurrency(null));
        assertThrows(DomainException.class, () -> OfferRules.normalizeCurrency("  "));
        assertThrows(DomainException.class, () -> OfferRules.normalizeCurrency("US"));
        assertThrows(DomainException.class, () -> OfferRules.normalizeCurrency("TOOLONGCURRENCY"));
        assertThrows(DomainException.class, () -> OfferRules.normalizeCurrency("123"));

        LocalDate start = LocalDate.of(2027, 2, 1);
        Instant future = NOW.plusSeconds(3600);
        assertThrows(DomainException.class, () -> OfferRules.validateCreate(null, start, future, null, NOW));
        assertThrows(DomainException.class, () -> OfferRules.validateCreate(BigDecimal.ZERO, start, future, null, NOW));
        assertThrows(DomainException.class, () -> OfferRules.validateCreate(BigDecimal.TEN, null, future, null, NOW));
        assertThrows(DomainException.class, () -> OfferRules.validateCreate(BigDecimal.TEN, start, null, null, NOW));
        assertThrows(DomainException.class, () -> OfferRules.validateCreate(BigDecimal.TEN, start, NOW, null, NOW));
        assertThrows(DomainException.class, () -> OfferRules.validateCreate(BigDecimal.TEN, start, future, "x".repeat(4001), NOW));

        assertThrows(ConflictException.class, () -> OfferRules.requireOfferableApplication(ApplicationStatus.SUBMITTED));
        JobOffer nonPending = new JobOffer(UUID.randomUUID(), UUID.randomUUID(), BigDecimal.TEN, "THB", start, future, null, JobOffer.Status.ACCEPTED, null, NOW, NOW);
        assertThrows(ConflictException.class, () -> OfferRules.requirePending(nonPending));

        assertNull(OfferRules.normalizeNote(null));
        assertNull(OfferRules.normalizeNote("   "));
        assertThrows(DomainException.class, () -> OfferRules.normalizeNote("x".repeat(1001)));
    }
}
