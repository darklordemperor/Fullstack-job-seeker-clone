package com.darklordempeor.jobsdb.application.usecase.jobseeker;

import com.darklordempeor.jobsdb.application.model.RecommendationModels.*;
import com.darklordempeor.jobsdb.application.model.HiringModels.Page;
import com.darklordempeor.jobsdb.application.port.*;
import com.darklordempeor.jobsdb.application.usecase.employer.JobEnrichment;
import com.darklordempeor.jobsdb.domain.model.*;
import java.time.Instant;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class RecommendationUseCaseTest {
    final RecommendationPort port=mock(RecommendationPort.class);final JobSummaryPort summaries=mock(JobSummaryPort.class);
    final RecommendationUseCase useCase=new RecommendationUseCase(port,new JobEnrichment(summaries));final UUID user=UUID.randomUUID();
    final RecommendationProfile empty=new RecommendationProfile(null,null,null,null,null);
    @Test void respectsOptOutWithoutQueryingOrExposingPrivateCriteria() {
        when(port.preference(user)).thenReturn(new Preference(false,new RecommendationProfile(List.of("Java"),"Bangkok",100,200,"THB")));
        var result=useCase.recommend(user,-1,100);assertThat(result.enabled()).isFalse();assertThat(result.hasCriteria()).isFalse();assertThat(result.jobs().content()).isEmpty();
        verify(port,never()).recommend(any(),any(),anyInt(),anyInt());verifyNoInteractions(summaries);
    }
    @Test void distinguishesAnEnabledColdStartFromDisabledRecommendations() {
        when(port.preference(user)).thenReturn(new Preference(true,empty));var result=useCase.recommend(user,0,0);assertThat(result.enabled()).isTrue();assertThat(result.hasCriteria()).isFalse();assertThat(result.jobs().content()).isEmpty();
        verify(port,never()).recommend(any(),any(),anyInt(),anyInt());
    }
    @Test void preservesEvidenceRankingAndBatchesOnlyTheRequestedPage() {
        var profile=new RecommendationProfile(List.of("Java"),"Bangkok",100,200,"THB");var id=UUID.randomUUID();
        var job=new Job(id,UUID.randomUUID(),"Java","Description","Bangkok",100,200,"THB",JobStatus.ACTIVE,Instant.now());
        when(port.preference(user)).thenReturn(new Preference(true,profile));when(port.recommend(user,profile,0,20)).thenReturn(new Page<>(List.of(new Match(job,List.of("java"),true,true)),1,1,0));
        when(summaries.summaries(List.of(id))).thenReturn(Map.of(id,new JobSummaryPort.Summary("Company",0)));
        var result=useCase.recommend(user,-1,100);assertThat(result.hasCriteria()).isTrue();assertThat(result.jobs().content().getFirst().score()).isEqualTo(60);assertThat(result.jobs().content().getFirst().job().companyName()).isEqualTo("Company");
        when(port.recommend(user,profile,0,1)).thenReturn(Page.of(List.of(),0,0,1));assertThat(useCase.recommend(user,0,0).jobs().content()).isEmpty();verify(port).recommend(user,profile,0,1);
    }
}
