package com.darklordempeor.jobsdb.infrastructure.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Clock;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class ApiWriteRateLimitFilter extends OncePerRequestFilter {
    private final boolean enabled;
    private final int maxRequests;
    private final long windowSeconds;
    private final Clock clock;
    private final ConcurrentHashMap<String, WindowCounter> counters = new ConcurrentHashMap<>();

    @Autowired
    public ApiWriteRateLimitFilter(
            @Value("${api.rate-limit.enabled:true}") boolean enabled,
            @Value("${api.rate-limit.max-requests:120}") int maxRequests,
            @Value("${api.rate-limit.window-seconds:60}") long windowSeconds) {
        this(enabled, maxRequests, windowSeconds, Clock.systemUTC());
    }

    ApiWriteRateLimitFilter(boolean enabled, int maxRequests, long windowSeconds, Clock clock) {
        this.enabled = enabled;
        this.maxRequests = Math.max(1, maxRequests);
        this.windowSeconds = Math.max(1, windowSeconds);
        this.clock = clock;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        if (!enabled || !isRateLimitedEndpoint(request.getMethod(), request.getRequestURI())) {
            filterChain.doFilter(request, response);
            return;
        }

        long nowEpochSecond = clock.instant().getEpochSecond();
        String key = resolveClientIp(request) + "|" + request.getMethod() + "|" + request.getRequestURI();
        WindowCounter counter = counters.compute(key, (k, existing) -> {
            if (existing == null || nowEpochSecond - existing.windowStartEpochSecond >= windowSeconds) {
                return new WindowCounter(nowEpochSecond, new AtomicInteger(1));
            }
            existing.count.incrementAndGet();
            return existing;
        });

        int current = counter.count.get();
        response.setHeader("X-RateLimit-Limit", String.valueOf(maxRequests));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(Math.max(0, maxRequests - current)));

        if (current > maxRequests) {
            long retryAfter = Math.max(1, windowSeconds - (nowEpochSecond - counter.windowStartEpochSecond));
            response.setStatus(429);
            response.setHeader("Retry-After", String.valueOf(retryAfter));
            response.setContentType("application/json");
            response.getWriter().write("{\"success\":false,\"data\":null,\"message\":\"Rate limit exceeded for this operation. Please retry shortly.\",\"timestamp\":\""
                    + Instant.now(clock) + "\"}");
            return;
        }

        if (counters.size() > 10_000) {
            counters.entrySet().removeIf(entry -> nowEpochSecond - entry.getValue().windowStartEpochSecond >= windowSeconds);
        }
        filterChain.doFilter(request, response);
    }

    static boolean isRateLimitedEndpoint(String method, String uri) {
        if (uri == null || method == null) return false;
        if ("POST".equalsIgnoreCase(method)) {
            return "/api/applications".equals(uri) || "/api/job-seeker/resumes".equals(uri);
        }
        if ("GET".equalsIgnoreCase(method)) {
            return "/api/job-seeker/data-export".equals(uri)
                    || "/api/employer/analytics/export.csv".equals(uri)
                    || (uri.startsWith("/api/employer/jobs/") && uri.endsWith("/applicants/export.csv"));
        }
        return false;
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
