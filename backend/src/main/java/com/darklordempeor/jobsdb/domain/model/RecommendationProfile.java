package com.darklordempeor.jobsdb.domain.model;

import java.util.List;
import java.util.Locale;

public record RecommendationProfile(List<String> skills, String location, Integer salaryMin, Integer salaryMax, String currency) {
    public RecommendationProfile {
        skills = skills == null ? List.of() : skills.stream().filter(java.util.Objects::nonNull).map(RecommendationProfile::text).filter(value -> !value.isEmpty()).distinct().sorted().limit(100).toList();
        location = text(location);
        currency = text(currency).toUpperCase(Locale.ROOT);
    }
    public boolean salaryReady() {
        return (salaryMin != null || salaryMax != null) && currency.matches("[A-Z]{3}")
            && (salaryMin == null || salaryMin >= 0) && (salaryMax == null || salaryMax >= 0)
            && (salaryMin == null || salaryMax == null || salaryMin <= salaryMax);
    }
    public boolean hasCriteria() { return !skills.isEmpty() || !location.isEmpty() || salaryReady(); }
    private static String text(String value) { return value == null ? "" : value.strip().toLowerCase(Locale.ROOT); }
}
