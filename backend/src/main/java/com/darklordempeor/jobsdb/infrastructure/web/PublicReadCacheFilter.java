package com.darklordempeor.jobsdb.infrastructure.web;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class PublicReadCacheFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        if ("GET".equalsIgnoreCase(request.getMethod())
                && request.getHeader(HttpHeaders.AUTHORIZATION) == null) {
            String path = request.getRequestURI();
            if ("/api/jobs/sitemap.xml".equals(path) || "/api/jobs/feed.xml".equals(path)) {
                setCacheControlIfAbsent(response, "public, max-age=300");
            } else if (isPublicCatalogPath(path)) {
                setCacheControlIfAbsent(response, "public, max-age=30");
            }
        }
        filterChain.doFilter(request, response);
    }

    private boolean isPublicCatalogPath(String path) {
        if (path == null) {
            return false;
        }
        return "/api/jobs".equals(path)
                || path.startsWith("/api/jobs/")
                || "/api/companies".equals(path)
                || path.startsWith("/api/companies/");
    }

    private void setCacheControlIfAbsent(HttpServletResponse response, String value) {
        if (response.getHeader(HttpHeaders.CACHE_CONTROL) == null) {
            response.setHeader(HttpHeaders.CACHE_CONTROL, value);
        }
    }
}
