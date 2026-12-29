package com.darklordempeor.jobsdb.infrastructure.observability;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class CorrelationIdFilterTest {
    @Test
    void preservesValidHeaderGeneratesFallbackAndClearsMdc() throws Exception {
        CorrelationIdFilter filter = new CorrelationIdFilter();
        AtomicReference<String> seenInChain = new AtomicReference<>();

        MockHttpServletRequest reqWithId = new MockHttpServletRequest("GET", "/api/jobs");
        reqWithId.addHeader(CorrelationIdFilter.HEADER_NAME, "req-abc-123");
        MockHttpServletResponse resWithId = new MockHttpServletResponse();
        filter.doFilter(reqWithId, resWithId, (r, s) -> seenInChain.set(MDC.get(CorrelationIdFilter.MDC_KEY)));

        assertEquals("req-abc-123", seenInChain.get());
        assertEquals("req-abc-123", resWithId.getHeader(CorrelationIdFilter.HEADER_NAME));
        assertNull(MDC.get(CorrelationIdFilter.MDC_KEY));

        MockHttpServletRequest reqInvalid = new MockHttpServletRequest("GET", "/api/jobs");
        reqInvalid.addHeader(CorrelationIdFilter.HEADER_NAME, "bad\nheader");
        MockHttpServletResponse resInvalid = new MockHttpServletResponse();
        filter.doFilter(reqInvalid, resInvalid, (r, s) -> seenInChain.set(MDC.get(CorrelationIdFilter.MDC_KEY)));

        assertNotNull(resInvalid.getHeader(CorrelationIdFilter.HEADER_NAME));
        assertEquals(seenInChain.get(), resInvalid.getHeader(CorrelationIdFilter.HEADER_NAME));
        assertNull(MDC.get(CorrelationIdFilter.MDC_KEY));
    }
}
