package com.darklordempeor.jobsdb.infrastructure.realtime;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.darklordempeor.jobsdb.application.port.RealtimeEventPort;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class InMemoryRealtimeEventBrokerTest {
    @Test
    void deliversScopedEventsAndCleansUpOnClose() throws Exception {
        InMemoryRealtimeEventBroker broker = new InMemoryRealtimeEventBroker();
        UUID userA = UUID.randomUUID();
        UUID userB = UUID.randomUUID();
        UUID appId = UUID.randomUUID();

        List<RealtimeEventPort.Event> receivedA = new ArrayList<>();
        List<RealtimeEventPort.Event> receivedB = new ArrayList<>();

        try (AutoCloseable subA = broker.subscribe(userA, receivedA::add);
             AutoCloseable subB = broker.subscribe(userB, receivedB::add)) {
            assertEquals(1, broker.subscriberCount(userA));
            broker.publishNotification(userA, "NEW_APPLICATION", "/employer/applicants/1");
            broker.publishMessage(userA, appId, 4L);

            assertEquals(2, receivedA.size());
            assertEquals("notification", receivedA.get(0).type());
            assertEquals("message", receivedA.get(1).type());
            assertEquals(4L, receivedA.get(1).sequence());
            assertEquals(0, receivedB.size());
        }

        assertEquals(0, broker.subscriberCount(userA));
        assertEquals(0, broker.subscriberCount(userB));
    }
}
