package com.darklordempeor.jobsdb.infrastructure.observability;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.UUID;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class CorrelationIdFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(CorrelationIdFilter.class);
    public static final String HEADER_NAME = "X-Request-Id";
    public static final String MDC_KEY = "requestId";
    public static final String MDC_METHOD_KEY = "httpMethod";
    public static final String MDC_PATH_KEY = "httpPath";
    private static final Pattern SAFE_ID = Pattern.compile("^[A-Za-z0-9._-]{1,64}$");

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String incoming = request.getHeader(HEADER_NAME);
        String requestId = (incoming != null && SAFE_ID.matcher(incoming.trim()).matches())
                ? incoming.trim()
                : UUID.randomUUID().toString();
        String method = request.getMethod() == null ? "UNKNOWN" : request.getMethod();
        String path = request.getRequestURI() == null ? "/" : request.getRequestURI();

        MDC.put(MDC_KEY, requestId);
        MDC.put(MDC_METHOD_KEY, method);
        MDC.put(MDC_PATH_KEY, path);
        response.setHeader(HEADER_NAME, requestId);

        long startNanos = System.nanoTime();
        try {
            filterChain.doFilter(request, response);
        } finally {
            long latencyMs = (System.nanoTime() - startNanos) / 1_000_000L;
            if (path.startsWith("/actuator")) {
                log.debug("http_request method={} path={} status={} latencyMs={}", method, path, response.getStatus(), latencyMs);
            } else {
                log.info("http_request method={} path={} status={} latencyMs={}", method, path, response.getStatus(), latencyMs);
            }
            MDC.remove(MDC_KEY);
            MDC.remove(MDC_METHOD_KEY);
            MDC.remove(MDC_PATH_KEY);
        }
    }
}
