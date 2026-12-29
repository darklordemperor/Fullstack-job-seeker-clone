package com.darklordempeor.jobsdb.application.usecase.offer;

import static org.junit.jupiter.api.Assertions.assertEquals;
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
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import com.darklordempeor.jobsdb.domain.model.ApplicationStatus;
import com.darklordempeor.jobsdb.domain.model.JobOffer;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class OfferUseCaseTest {
    private static final Instant NOW = Instant.parse("2026-12-29T00:00:00Z");

    @Test
    void createsRespondsAndEnforcesOfferLifecycleRules() {
        OfferPort port = mock(OfferPort.class);
        NotificationPublisher notifications = mock(NotificationPublisher.class);
        OfferUseCase useCase = new OfferUseCase(port, notifications, Clock.fixed(NOW, ZoneOffset.UTC));

        UUID employerId = UUID.randomUUID();
        UUID candidateId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();
        UUID appId = UUID.randomUUID();

        when(port.lockApplication(appId)).thenReturn(Optional.of(
                new OfferPort.ApplicationContext(appId, jobId, "Senior Engineer", employerId, candidateId, ApplicationStatus.REVIEWING)));
        when(port.hasPendingOffer(appId)).thenReturn(false);
        when(port.create(any(), eq(employerId), eq(candidateId))).thenAnswer(inv -> inv.getArgument(0));

        JobOffer created = useCase.createOffer(employerId, appId, new OfferCommand(
                new BigDecimal("120000"), "thb", LocalDate.of(2027, 2, 1), NOW.plusSeconds(86400), "Hybrid 3 days"));
        assertEquals("THB", created.currency());
        assertEquals(JobOffer.Status.PENDING, created.status());
        verify(notifications).offerSent(candidateId, appId, created.id(), "Senior Engineer");

        when(port.findOffer(created.id())).thenReturn(Optional.of(
                new OfferPort.StoredOffer(created, employerId, candidateId, jobId, "Senior Engineer")));
        when(port.updateStatus(eq(created.id()), eq(JobOffer.Status.ACCEPTED), eq("Excited to join"), eq(NOW)))
                .thenReturn(new JobOffer(created.id(), appId, created.salaryAmount(), created.currency(),
                        created.startDate(), created.expiresAt(), created.terms(), JobOffer.Status.ACCEPTED,
                        "Excited to join", created.createdAt(), NOW));

        JobOffer accepted = useCase.respondToOffer(candidateId, created.id(), true, "Excited to join");
        assertEquals(JobOffer.Status.ACCEPTED, accepted.status());
        verify(notifications).offerResponded(employerId, jobId, appId, created.id(), "Senior Engineer", true);

        assertThrows(ResourceNotFoundException.class, () -> useCase.withdrawOffer(UUID.randomUUID(), created.id()));

        when(port.hasPendingOffer(appId)).thenReturn(true);
        assertThrows(ConflictException.class, () -> useCase.createOffer(employerId, appId, new OfferCommand(
                new BigDecimal("120000"), "THB", LocalDate.of(2027, 2, 1), NOW.plusSeconds(86400), null)));
    }
}
