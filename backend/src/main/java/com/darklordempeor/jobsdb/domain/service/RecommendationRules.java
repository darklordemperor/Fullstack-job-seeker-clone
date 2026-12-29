package com.darklordempeor.jobsdb.domain.service;

public final class RecommendationRules {
    public static final int SKILL_POINTS = 10;
    public static final int MAX_SKILLS = 5;
    public static final int LOCATION_POINTS = 25;
    public static final int SALARY_POINTS = 25;
    private RecommendationRules() {}
    public static int score(int skillMatches, boolean location, boolean salary) {
        return Math.min(MAX_SKILLS, Math.max(0, skillMatches)) * SKILL_POINTS
            + (location ? LOCATION_POINTS : 0) + (salary ? SALARY_POINTS : 0);
    }
}
