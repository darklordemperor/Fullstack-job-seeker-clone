package com.darklordempeor.jobsdb.infrastructure.observability;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.servlet.FilterChain;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class CorrelationIdFilterTest {

    @Test
    void preservesValidRequestIdAndCleansUpMdc() throws Exception {
        CorrelationIdFilter filter = new CorrelationIdFilter();
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/jobs");
        request.addHeader(CorrelationIdFilter.HEADER_NAME, "req-123.abc");
        MockHttpServletResponse response = new MockHttpServletResponse();

        AtomicReference<String> seenRequestId = new AtomicReference<>();
        AtomicReference<String> seenMethod = new AtomicReference<>();
        AtomicReference<String> seenPath = new AtomicReference<>();
        FilterChain chain = (req, res) -> {
            seenRequestId.set(MDC.get(CorrelationIdFilter.MDC_KEY));
            seenMethod.set(MDC.get(CorrelationIdFilter.MDC_METHOD_KEY));
            seenPath.set(MDC.get(CorrelationIdFilter.MDC_PATH_KEY));
        };

        filter.doFilter(request, response, chain);

        assertThat(response.getHeader(CorrelationIdFilter.HEADER_NAME)).isEqualTo("req-123.abc");
        assertThat(seenRequestId.get()).isEqualTo("req-123.abc");
        assertThat(seenMethod.get()).isEqualTo("GET");
        assertThat(seenPath.get()).isEqualTo("/api/jobs");
        assertThat(MDC.get(CorrelationIdFilter.MDC_KEY)).isNull();
        assertThat(MDC.get(CorrelationIdFilter.MDC_METHOD_KEY)).isNull();
        assertThat(MDC.get(CorrelationIdFilter.MDC_PATH_KEY)).isNull();
    }

    @Test
    void replacesUnsafeHeaderWithGeneratedUuid() throws Exception {
        CorrelationIdFilter filter = new CorrelationIdFilter();
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/actuator/health");
        request.addHeader(CorrelationIdFilter.HEADER_NAME, "bad\r\ninjected header!");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, (req, res) -> {});

        String assigned = response.getHeader(CorrelationIdFilter.HEADER_NAME);
        assertThat(assigned).isNotBlank().doesNotContain("bad");
    }
}
