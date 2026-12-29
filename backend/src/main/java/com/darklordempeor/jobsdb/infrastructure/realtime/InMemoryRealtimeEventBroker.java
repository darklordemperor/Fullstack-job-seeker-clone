package com.darklordempeor.jobsdb.infrastructure.realtime;

import com.darklordempeor.jobsdb.application.port.RealtimeEventPort;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.function.Consumer;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Component
public class InMemoryRealtimeEventBroker implements RealtimeEventPort {
    private final ConcurrentHashMap<UUID, CopyOnWriteArrayList<Consumer<Event>>> subscribers = new ConcurrentHashMap<>();

    @Override
    public AutoCloseable subscribe(UUID userId, Consumer<Event> listener) {
        subscribers.computeIfAbsent(userId, ignored -> new CopyOnWriteArrayList<>()).add(listener);
        return () -> unsubscribe(userId, listener);
    }

    @Override
    public void publishNotification(UUID recipientId, String kind, String href) {
        dispatchAfterCommit(recipientId, new Event("notification", kind, href, null, null));
    }

    @Override
    public void publishMessage(UUID recipientId, UUID applicationId, long sequence) {
        dispatchAfterCommit(recipientId, new Event("message", "APPLICATION_MESSAGE", null, applicationId, sequence));
    }

    public int subscriberCount(UUID userId) {
        List<Consumer<Event>> list = subscribers.get(userId);
        return list == null ? 0 : list.size();
    }

    private void dispatchAfterCommit(UUID recipientId, Event event) {
        Runnable emit = () -> emitNow(recipientId, event);
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    emit.run();
                }
            });
        } else {
            emit.run();
        }
    }

    private void emitNow(UUID recipientId, Event event) {
        List<Consumer<Event>> list = subscribers.get(recipientId);
        if (list == null || list.isEmpty()) {
            return;
        }
        for (Consumer<Event> listener : list) {
            try {
                listener.accept(event);
            } catch (RuntimeException ignored) {
                unsubscribe(recipientId, listener);
            }
        }
    }

    private void unsubscribe(UUID userId, Consumer<Event> listener) {
        subscribers.computeIfPresent(userId, (k, list) -> {
            list.remove(listener);
            return list.isEmpty() ? null : list;
        });
    }
}
