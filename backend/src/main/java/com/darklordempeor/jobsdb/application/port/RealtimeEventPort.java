package com.darklordempeor.jobsdb.application.port;

import java.util.UUID;
import java.util.function.Consumer;

public interface RealtimeEventPort {
    record Event(String type, String kind, String href, UUID applicationId, Long sequence) {}

    AutoCloseable subscribe(UUID userId, Consumer<Event> listener);

    void publishNotification(UUID recipientId, String kind, String href);

    void publishMessage(UUID recipientId, UUID applicationId, long sequence);

    static RealtimeEventPort noop() {
        return new RealtimeEventPort() {
            @Override
            public AutoCloseable subscribe(UUID userId, Consumer<Event> listener) {
                return () -> {};
            }

            @Override
            public void publishNotification(UUID recipientId, String kind, String href) {}

            @Override
            public void publishMessage(UUID recipientId, UUID applicationId, long sequence) {}
        };
    }
}
