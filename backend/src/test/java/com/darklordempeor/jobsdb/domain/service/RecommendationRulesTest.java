package com.darklordempeor.jobsdb.domain.service;

import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;

class RecommendationRulesTest {
    @Test void explainsScoresWithBoundedSkillLocationAndSalaryContributions() {
        assertThat(RecommendationRules.score(0,false,false)).isZero();assertThat(RecommendationRules.score(-1,false,false)).isZero();
        assertThat(RecommendationRules.score(1,false,false)).isEqualTo(10);assertThat(RecommendationRules.score(0,true,false)).isEqualTo(25);
        assertThat(RecommendationRules.score(0,false,true)).isEqualTo(25);assertThat(RecommendationRules.score(2,true,true)).isEqualTo(70);
        assertThat(RecommendationRules.score(100,true,true)).isEqualTo(100);
    }
}
