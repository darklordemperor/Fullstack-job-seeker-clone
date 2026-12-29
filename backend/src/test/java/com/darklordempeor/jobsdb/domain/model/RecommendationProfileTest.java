package com.darklordempeor.jobsdb.domain.model;

import java.util.*;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;

class RecommendationProfileTest {
    @Test void normalizesAndDeduplicatesUsableSkillsWithoutInventingColdStartCriteria() {
        var profile=new RecommendationProfile(Arrays.asList(null," Java ","java"," SQL ","")," Bangkok ",100,200," thb ");
        assertThat(profile.skills()).containsExactly("java","sql");assertThat(profile.location()).isEqualTo("bangkok");assertThat(profile.currency()).isEqualTo("THB");assertThat(profile.hasCriteria()).isTrue();
        assertThat(new RecommendationProfile(null,null,null,null,null).hasCriteria()).isFalse();
        assertThat(new RecommendationProfile(List.of("Java"),"",null,null,"").hasCriteria()).isTrue();
        assertThat(new RecommendationProfile(List.of(),"Bangkok",null,null,"").hasCriteria()).isTrue();
        assertThat(new RecommendationProfile(List.of(),"",0,null,"THB").hasCriteria()).isTrue();
    }
    @Test void requiresValidSameCurrencySalaryCriteriaAndHandlesLegacyInvalidValues() {
        for(var profile:List.of(
            new RecommendationProfile(null,"",null,null,"THB"),new RecommendationProfile(null,"",100,null,""),
            new RecommendationProfile(null,"",100,null,"THBA"),new RecommendationProfile(null,"",-1,null,"THB"),
            new RecommendationProfile(null,"",null,-1,"THB"),new RecommendationProfile(null,"",200,100,"THB")))assertThat(profile.salaryReady()).isFalse();
        for(var profile:List.of(new RecommendationProfile(null,"",null,0,"THB"),new RecommendationProfile(null,"",0,null,"THB"),new RecommendationProfile(null,"",0,0,"THB")))assertThat(profile.salaryReady()).isTrue();
    }
    @Test void boundsLegacySkillLists() {
        assertThat(new RecommendationProfile(java.util.stream.IntStream.range(0,120).mapToObj(i->"skill "+i).toList(),"",null,null,"").skills()).hasSize(100);
    }
}
