package com.darklordempeor.jobsdb.infrastructure.cache;

import com.darklordempeor.jobsdb.application.port.CachePort;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(prefix = "cache.redis", name = "enabled", havingValue = "false", matchIfMissing = true)
public class InMemoryCacheAdapter implements CachePort {
    private final Clock clock;
    private final ConcurrentHashMap<String, Entry> store = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, CounterEntry> counters = new ConcurrentHashMap<>();

    @Autowired
    public InMemoryCacheAdapter() {
        this(Clock.systemUTC());
    }

    InMemoryCacheAdapter(Clock clock) {
        this.clock = clock;
    }

    @Override
    public Optional<String> get(String key) {
        Entry entry = store.get(key);
        if (entry == null) return Optional.empty();
        if (Instant.now(clock).isAfter(entry.expiresAt)) {
            store.remove(key, entry);
            return Optional.empty();
        }
        return Optional.of(entry.value);
    }

    @Override
    public void put(String key, String value, Duration ttl) {
        store.put(key, new Entry(value, Instant.now(clock).plus(ttl)));
    }

    @Override
    public void evict(String key) {
        store.remove(key);
        counters.remove(key);
    }

    @Override
    public long incrementWindow(String key, Duration window) {
        Instant now = Instant.now(clock);
        CounterEntry entry = counters.compute(key, (k, existing) -> {
            if (existing == null || now.isAfter(existing.expiresAt)) {
                return new CounterEntry(new AtomicLong(1), now.plus(window));
            }
            existing.count.incrementAndGet();
            return existing;
        });
        return entry.count.get();
    }

    private record Entry(String value, Instant expiresAt) {}
    private record CounterEntry(AtomicLong count, Instant expiresAt) {}
}
