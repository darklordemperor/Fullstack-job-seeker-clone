package com.darklordempeor.jobsdb.infrastructure.web;

import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.filter.ShallowEtagHeaderFilter;

@Configuration
public class WebCacheConfig {

    @Bean
    FilterRegistrationBean<ShallowEtagHeaderFilter> publicCatalogEtagFilter() {
        FilterRegistrationBean<ShallowEtagHeaderFilter> registration =
                new FilterRegistrationBean<>(new ShallowEtagHeaderFilter());
        registration.addUrlPatterns("/api/jobs", "/api/jobs/*", "/api/companies", "/api/companies/*");
        registration.setName("publicCatalogEtagFilter");
        return registration;
    }
}
