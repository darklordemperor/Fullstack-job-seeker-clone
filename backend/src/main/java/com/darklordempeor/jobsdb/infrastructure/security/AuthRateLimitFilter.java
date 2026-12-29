package com.darklordempeor.jobsdb.infrastructure.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Clock;
import java.time.Instant;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class AuthRateLimitFilter extends OncePerRequestFilter {
    private static final Set<String> PROTECTED_POST_PATHS = Set.of(
            "/api/auth/login",
            "/api/auth/register/job-seeker",
            "/api/auth/register/employer",
            "/api/auth/password/request",
            "/api/auth/password/reset",
            "/api/account/verification"
    );

    private final boolean enabled;
    private final int maxRequests;
    private final long windowSeconds;
    private final Clock clock;
    private final ConcurrentHashMap<String, WindowCounter> counters = new ConcurrentHashMap<>();

    @Autowired
    public AuthRateLimitFilter(
            @Value("${auth.rate-limit.enabled:true}") boolean enabled,
            @Value("${auth.rate-limit.max-requests:30}") int maxRequests,
            @Value("${auth.rate-limit.window-seconds:60}") long windowSeconds) {
        this(enabled, maxRequests, windowSeconds, Clock.systemUTC());
    }

    AuthRateLimitFilter(boolean enabled, int maxRequests, long windowSeconds, Clock clock) {
        this.enabled = enabled;
        this.maxRequests = Math.max(1, maxRequests);
        this.windowSeconds = Math.max(1, windowSeconds);
        this.clock = clock;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        if (!enabled || !"POST".equalsIgnoreCase(request.getMethod()) || !PROTECTED_POST_PATHS.contains(request.getRequestURI())) {
            filterChain.doFilter(request, response);
            return;
        }

        long nowEpochSecond = clock.instant().getEpochSecond();
        String key = resolveClientIp(request) + "|" + request.getRequestURI();
        WindowCounter counter = counters.compute(key, (k, existing) -> {
            if (existing == null || nowEpochSecond - existing.windowStartEpochSecond >= windowSeconds) {
                return new WindowCounter(nowEpochSecond, new AtomicInteger(1));
            }
            existing.count.incrementAndGet();
            return existing;
        });

        int currentCount = counter.count.get();
        response.setHeader("X-RateLimit-Limit", String.valueOf(maxRequests));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(Math.max(0, maxRequests - currentCount)));

        if (currentCount > maxRequests) {
            long retryAfter = Math.max(1, windowSeconds - (nowEpochSecond - counter.windowStartEpochSecond));
            response.setStatus(429);
            response.setHeader("Retry-After", String.valueOf(retryAfter));
            response.setContentType("application/json");
            response.getWriter().write("{\"success\":false,\"data\":null,\"message\":\"Too many requests. Please try again later.\",\"timestamp\":\""
                    + Instant.now(clock) + "\"}");
            return;
        }

        if (counters.size() > 10_000) {
            counters.entrySet().removeIf(entry -> nowEpochSecond - entry.getValue().windowStartEpochSecond >= windowSeconds);
        }

        filterChain.doFilter(request, response);
    }

    public void clear() {
        counters.clear();
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr() == null ? "unknown" : request.getRemoteAddr();
    }

    private record WindowCounter(long windowStartEpochSecond, AtomicInteger count) {}
}
