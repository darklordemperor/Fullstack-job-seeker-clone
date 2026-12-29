package com.darklordempeor.jobsdb.domain.model;

import com.darklordempeor.jobsdb.domain.exception.DomainException;

public record CandidateCriteria(String query, String location, String skill) {
    public CandidateCriteria {
        query = text(query, 150);
        location = text(location, 180);
        skill = text(skill, 120);
    }
    private static String text(String value, int limit) {
        String normalized = value == null ? "" : value.strip();
        if (normalized.length() > limit) throw new DomainException("Candidate filter exceeds " + limit + " characters");
        return normalized;
    }
}
