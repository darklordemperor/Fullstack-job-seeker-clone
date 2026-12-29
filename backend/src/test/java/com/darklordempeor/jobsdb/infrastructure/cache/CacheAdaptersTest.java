package com.darklordempeor.jobsdb.infrastructure.cache;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;

class CacheAdaptersTest {
    @Test
    void inMemoryCacheRespectsTtlEvictionAndWindowCounters() {
        AtomicReference<Instant> now = new AtomicReference<>(Instant.parse("2026-12-29T00:00:00Z"));
        Clock clock = new Clock() {
            @Override public ZoneOffset getZone() { return ZoneOffset.UTC; }
            @Override public Clock withZone(java.time.ZoneId zone) { return this; }
            @Override public Instant instant() { return now.get(); }
        };
        InMemoryCacheAdapter cache = new InMemoryCacheAdapter(clock);

        cache.put("jobs:page:0", "{\"ok\":true}", Duration.ofSeconds(30));
        assertEquals("{\"ok\":true}", cache.get("jobs:page:0").orElseThrow());

        now.set(now.get().plusSeconds(31));
        assertTrue(cache.get("jobs:page:0").isEmpty());

        assertEquals(1L, cache.incrementWindow("rate:1", Duration.ofSeconds(60)));
        assertEquals(2L, cache.incrementWindow("rate:1", Duration.ofSeconds(60)));
        cache.evict("rate:1");
        assertEquals(1L, cache.incrementWindow("rate:1", Duration.ofSeconds(60)));
    }

    @Test
    void respEncoderFormatsRedisCommandsCorrectly() {
        String encoded = new String(RespRedisCacheAdapter.encodeRespArray("GET", "mykey"), StandardCharsets.UTF_8);
        assertEquals("*2\r\n$3\r\nGET\r\n$5\r\nmykey\r\n", encoded);
    }
}
