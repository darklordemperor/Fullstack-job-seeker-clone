package com.darklordempeor.jobsdb.application.usecase.offer;

import com.darklordempeor.jobsdb.application.model.OfferCommand;
import com.darklordempeor.jobsdb.application.port.OfferPort;
import com.darklordempeor.jobsdb.application.usecase.notification.NotificationPublisher;
import com.darklordempeor.jobsdb.domain.exception.ConflictException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import com.darklordempeor.jobsdb.domain.model.JobOffer;
import com.darklordempeor.jobsdb.domain.service.OfferRules;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class OfferUseCase {
    private final OfferPort offers;
    private final NotificationPublisher notifications;
    private final Clock clock;

    @Autowired
    public OfferUseCase(OfferPort offers, NotificationPublisher notifications) {
        this(offers, notifications, Clock.systemUTC());
    }

    OfferUseCase(OfferPort offers, NotificationPublisher notifications, Clock clock) {
        this.offers = offers;
        this.notifications = notifications;
        this.clock = clock;
    }

    public JobOffer createOffer(UUID employerId, UUID applicationId, OfferCommand command) {
        OfferPort.ApplicationContext ctx = offers.lockApplication(applicationId)
                .filter(c -> c.employerId().equals(employerId))
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));

        OfferRules.requireOfferableApplication(ctx.status());
        if (offers.hasPendingOffer(applicationId)) {
            throw new ConflictException("An active pending offer already exists for this application");
        }

        Instant now = Instant.now(clock);
        String currency = OfferRules.normalizeCurrency(command.currency());
        OfferRules.validateCreate(command.salaryAmount(), command.startDate(), command.expiresAt(), command.terms(), now);
        String terms = command.terms() == null || command.terms().isBlank() ? null : command.terms().trim();

        JobOffer created = offers.create(new JobOffer(
                UUID.randomUUID(),
                applicationId,
                command.salaryAmount(),
                currency,
                command.startDate(),
                command.expiresAt(),
                terms,
                JobOffer.Status.PENDING,
                null,
                now,
                null), employerId, ctx.candidateId());

        notifications.offerSent(ctx.candidateId(), applicationId, created.id(), ctx.jobTitle());
        return created;
    }

    @Transactional(readOnly = true)
    public List<JobOffer> listForEmployer(UUID employerId, UUID applicationId) {
        OfferPort.ApplicationContext ctx = offers.lockApplication(applicationId)
                .filter(c -> c.employerId().equals(employerId))
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        return offers.listByApplication(ctx.applicationId());
    }

    @Transactional(readOnly = true)
    public List<JobOffer> listForCandidate(UUID candidateId, UUID applicationId) {
        OfferPort.ApplicationContext ctx = offers.lockApplication(applicationId)
                .filter(c -> c.candidateId().equals(candidateId))
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        return offers.listByApplication(ctx.applicationId());
    }

    public JobOffer withdrawOffer(UUID employerId, UUID offerId) {
        OfferPort.StoredOffer stored = offers.findOffer(offerId)
                .filter(o -> o.employerId().equals(employerId))
                .orElseThrow(() -> new ResourceNotFoundException("Offer not found"));
        offers.lockApplication(stored.offer().applicationId());
        OfferRules.requirePending(stored.offer());

        JobOffer updated = offers.updateStatus(offerId, JobOffer.Status.WITHDRAWN, null, Instant.now(clock));
        notifications.offerWithdrawn(stored.candidateId(), stored.offer().applicationId(), offerId, stored.jobTitle());
        return updated;
    }

    public JobOffer respondToOffer(UUID candidateId, UUID offerId, boolean accept, String note) {
        OfferPort.StoredOffer stored = offers.findOffer(offerId)
                .filter(o -> o.candidateId().equals(candidateId))
                .orElseThrow(() -> new ResourceNotFoundException("Offer not found"));
        offers.lockApplication(stored.offer().applicationId());
        OfferRules.requirePending(stored.offer());

        Instant now = Instant.now(clock);
        if (!stored.offer().expiresAt().isAfter(now)) {
            offers.updateStatus(offerId, JobOffer.Status.EXPIRED, null, now);
            throw new ConflictException("Offer has expired");
        }

        String normalizedNote = OfferRules.normalizeNote(note);
        JobOffer.Status next = accept ? JobOffer.Status.ACCEPTED : JobOffer.Status.DECLINED;
        JobOffer updated = offers.updateStatus(offerId, next, normalizedNote, now);
        notifications.offerResponded(stored.employerId(), stored.jobId(), stored.offer().applicationId(), offerId, stored.jobTitle(), accept);
        return updated;
    }
}
