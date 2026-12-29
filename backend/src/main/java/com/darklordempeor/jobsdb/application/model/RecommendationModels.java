package com.darklordempeor.jobsdb.application.model;

import com.darklordempeor.jobsdb.domain.model.Job;
import com.darklordempeor.jobsdb.domain.model.RecommendationProfile;
import com.darklordempeor.jobsdb.domain.service.RecommendationRules;
import java.util.List;

public final class RecommendationModels {
    private RecommendationModels() {}
    public record Preference(boolean enabled, RecommendationProfile profile) {}
    public record Match(Job job, List<String> matchedSkills, boolean locationMatch, boolean salaryMatch) {
        public int score() { return RecommendationRules.score(matchedSkills.size(),locationMatch,salaryMatch); }
    }
    public record RecommendedJob(JobView job, List<String> matchedSkills, boolean locationMatch, boolean salaryMatch, int score) {}
    public record Result(boolean enabled, boolean hasCriteria, HiringModels.Page<RecommendedJob> jobs) {}
}
