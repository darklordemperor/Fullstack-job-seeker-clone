package com.darklordempeor.jobsdb.application.port;

import java.util.UUID;

/** Durable first-publication matches matured into mail; no historical discovery/backfill. */
public interface JobAlertEmailPort {
    void queueDue(int maximumRecipients);
    String renderQueued(UUID outboxId);
}
