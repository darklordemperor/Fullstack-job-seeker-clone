package com.darklordempeor.jobsdb.application.usecase.notification;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.HiringModels;
import com.darklordempeor.jobsdb.application.model.MessagingModels;
import com.darklordempeor.jobsdb.application.port.NotificationPort;
import com.darklordempeor.jobsdb.application.port.RealtimeEventPort;
import com.darklordempeor.jobsdb.domain.model.ApplicationMessage;
import com.darklordempeor.jobsdb.domain.model.ApplicationStatus;
import com.darklordempeor.jobsdb.domain.model.Job;
import com.darklordempeor.jobsdb.domain.model.JobApplication;
import com.darklordempeor.jobsdb.domain.model.JobStatus;
import java.time.Instant;
import java.util.UUID;
import java.util.function.Consumer;
import org.junit.jupiter.api.Test;

class RealtimeStreamUseCaseTest {
    @Test
    void delegatesSubscriptionToRealtimePort() throws Exception {
        RealtimeEventPort port = mock(RealtimeEventPort.class);
        AutoCloseable handle = mock(AutoCloseable.class);
        UUID userId = UUID.randomUUID();
        Consumer<RealtimeEventPort.Event> listener = evt -> {};
        when(port.subscribe(userId, listener)).thenReturn(handle);

        RealtimeStreamUseCase useCase = new RealtimeStreamUseCase(port);
        assertEquals(handle, useCase.subscribe(userId, listener));
        verify(port).subscribe(userId, listener);

        // Also cover noop helper
        try (AutoCloseable noop = RealtimeEventPort.noop().subscribe(userId, listener)) {
            RealtimeEventPort.noop().publishNotification(userId, "TEST", "/");
            RealtimeEventPort.noop().publishMessage(userId, UUID.randomUUID(), 1L);
        }
    }

    @Test
    void publishesOfferAndRealtimeNotifications() {
        NotificationPort port = mock(NotificationPort.class);
        RealtimeEventPort realtime = mock(RealtimeEventPort.class);
        NotificationPublisher publisher = new NotificationPublisher(port, realtime);
        NotificationPublisher fallbackPublisher = new NotificationPublisher(port, null);

        UUID candidateId = UUID.randomUUID();
        UUID employerId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();
        UUID appId = UUID.randomUUID();
        UUID offerId = UUID.randomUUID();
        Instant now = Instant.now();

        publisher.offerSent(candidateId, appId, offerId, "Engineer");
        publisher.offerWithdrawn(candidateId, appId, offerId, "Engineer");
        publisher.offerResponded(employerId, jobId, appId, offerId, "Engineer", true);
        publisher.offerResponded(employerId, jobId, appId, offerId, "Engineer", false);

        Job job = new Job(jobId, employerId, "Engineer", "Desc", "Bangkok", 50000, 80000, "THB", JobStatus.ACTIVE, now);
        JobApplication app = new JobApplication(appId, jobId, candidateId, ApplicationStatus.SUBMITTED, now);
        HiringModels.ApplicationView view = new HiringModels.ApplicationView(appId, jobId, candidateId, ApplicationStatus.REVIEWING, now, "Engineer", "Acme", "Jane", "jane@test.com");
        publisher.submitted(app, job);
        publisher.statusChanged(view);
        publisher.withdrawn(view, employerId);

        MessagingModels.Context ctx = new MessagingModels.Context(appId, jobId, employerId, candidateId, ApplicationStatus.REVIEWING, false, false);
        ApplicationMessage msg = new ApplicationMessage(UUID.randomUUID(), 1L, ApplicationMessage.Sender.CANDIDATE, "Hi", now);
        publisher.message(ctx, msg, employerId);
        fallbackPublisher.message(ctx, msg, candidateId);

        verify(port, times(9)).publish(any());
        verify(realtime, times(8)).publishNotification(any(), any(), any());
        verify(realtime, times(1)).publishMessage(employerId, appId, 1L);
    }
}
