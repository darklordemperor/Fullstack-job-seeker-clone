package com.darklordempeor.jobsdb.infrastructure.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class ApiWriteRateLimitFilterTest {
    @Test
    void enforcesLimitAndSetsRateLimitHeadersOnProtectedEndpoints() throws Exception {
        Clock clock = Clock.fixed(Instant.parse("2026-12-29T12:00:00Z"), ZoneOffset.UTC);
        ApiWriteRateLimitFilter filter = new ApiWriteRateLimitFilter(true, 2, 60, clock);

        for (int i = 1; i <= 2; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/job-seeker/data-export");
            req.setRemoteAddr("10.0.0.1");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilterInternal(req, res, new MockFilterChain());
            assertThat(res.getStatus()).isEqualTo(200);
            assertThat(res.getHeader("X-RateLimit-Limit")).isEqualTo("2");
            assertThat(res.getHeader("X-RateLimit-Remaining")).isEqualTo(String.valueOf(2 - i));
        }

        MockHttpServletRequest blocked = new MockHttpServletRequest("GET", "/api/job-seeker/data-export");
        blocked.setRemoteAddr("10.0.0.1");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        filter.doFilterInternal(blocked, blockedRes, new MockFilterChain());
        assertThat(blockedRes.getStatus()).isEqualTo(429);
        assertThat(blockedRes.getHeader("Retry-After")).isNotBlank();
        assertThat(blockedRes.getHeader("X-RateLimit-Remaining")).isEqualTo("0");

        // Unprotected path bypasses rate limiter
        MockHttpServletRequest open = new MockHttpServletRequest("GET", "/api/jobs");
        MockHttpServletResponse openRes = new MockHttpServletResponse();
        filter.doFilterInternal(open, openRes, new MockFilterChain());
        assertThat(openRes.getStatus()).isEqualTo(200);
        assertThat(openRes.getHeader("X-RateLimit-Limit")).isNull();
    }
}
