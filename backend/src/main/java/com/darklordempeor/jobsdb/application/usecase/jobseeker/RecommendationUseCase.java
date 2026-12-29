package com.darklordempeor.jobsdb.application.usecase.jobseeker;

import com.darklordempeor.jobsdb.application.model.RecommendationModels.*;
import com.darklordempeor.jobsdb.application.model.HiringModels.Page;
import com.darklordempeor.jobsdb.application.port.RecommendationPort;
import com.darklordempeor.jobsdb.application.usecase.employer.JobEnrichment;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;

@Service
@Transactional(readOnly=true,isolation=Isolation.REPEATABLE_READ)
public class RecommendationUseCase {
    private final RecommendationPort recommendations;
    private final JobEnrichment enrichment;
    public RecommendationUseCase(RecommendationPort recommendations,JobEnrichment enrichment) {this.recommendations=recommendations;this.enrichment=enrichment;}
    public Result recommend(UUID user,int page,int size) {
        int index=Math.max(0,page),limit=Math.max(1,Math.min(20,size));
        var preference=recommendations.preference(user);
        if(!preference.enabled())return new Result(false,false,Page.of(List.of(),0,index,limit));
        if(!preference.profile().hasCriteria())return new Result(true,false,Page.of(List.of(),0,index,limit));
        var matches=recommendations.recommend(user,preference.profile(),index,limit);
        var jobs=enrichment.enrich(matches.content().stream().map(Match::job).toList());
        var content=IntStream.range(0,jobs.size()).mapToObj(i->{var match=matches.content().get(i);return new RecommendedJob(jobs.get(i),match.matchedSkills(),match.locationMatch(),match.salaryMatch(),match.score());}).toList();
        return new Result(true,true,new Page<>(content,matches.totalElements(),matches.totalPages(),matches.page()));
    }
}
