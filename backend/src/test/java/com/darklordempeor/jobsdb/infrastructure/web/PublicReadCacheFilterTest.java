package com.darklordempeor.jobsdb.infrastructure.web;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class PublicReadCacheFilterTest {

    @Test
    void setsShortPublicCacheForAnonymousJobAndCompanyReads() throws Exception {
        PublicReadCacheFilter filter = new PublicReadCacheFilter();

        MockHttpServletRequest jobsReq = new MockHttpServletRequest("GET", "/api/jobs");
        MockHttpServletResponse jobsRes = new MockHttpServletResponse();
        filter.doFilter(jobsReq, jobsRes, (req, res) -> {});
        assertThat(jobsRes.getHeader(HttpHeaders.CACHE_CONTROL)).isEqualTo("public, max-age=30");

        MockHttpServletRequest sitemapReq = new MockHttpServletRequest("GET", "/api/jobs/sitemap.xml");
        MockHttpServletResponse sitemapRes = new MockHttpServletResponse();
        filter.doFilter(sitemapReq, sitemapRes, (req, res) -> {});
        assertThat(sitemapRes.getHeader(HttpHeaders.CACHE_CONTROL)).isEqualTo("public, max-age=300");

        MockHttpServletRequest companyReq = new MockHttpServletRequest("GET", "/api/companies/123");
        MockHttpServletResponse companyRes = new MockHttpServletResponse();
        filter.doFilter(companyReq, companyRes, (req, res) -> {});
        assertThat(companyRes.getHeader(HttpHeaders.CACHE_CONTROL)).isEqualTo("public, max-age=30");
    }

    @Test
    void doesNotCacheAuthenticatedOrPrivateOrWriteRequests() throws Exception {
        PublicReadCacheFilter filter = new PublicReadCacheFilter();

        MockHttpServletRequest authReq = new MockHttpServletRequest("GET", "/api/jobs");
        authReq.addHeader(HttpHeaders.AUTHORIZATION, "Bearer token");
        MockHttpServletResponse authRes = new MockHttpServletResponse();
        filter.doFilter(authReq, authRes, (req, res) -> {});
        assertThat(authRes.getHeader(HttpHeaders.CACHE_CONTROL)).isNull();

        MockHttpServletRequest privateReq = new MockHttpServletRequest("GET", "/api/job-seeker/profile");
        MockHttpServletResponse privateRes = new MockHttpServletResponse();
        filter.doFilter(privateReq, privateRes, (req, res) -> {});
        assertThat(privateRes.getHeader(HttpHeaders.CACHE_CONTROL)).isNull();

        MockHttpServletRequest postReq = new MockHttpServletRequest("POST", "/api/jobs");
        MockHttpServletResponse postRes = new MockHttpServletResponse();
        filter.doFilter(postReq, postRes, (req, res) -> {});
        assertThat(postRes.getHeader(HttpHeaders.CACHE_CONTROL)).isNull();
    }
}
