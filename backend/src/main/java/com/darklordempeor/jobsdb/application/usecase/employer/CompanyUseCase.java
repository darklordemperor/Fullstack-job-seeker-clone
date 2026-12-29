package com.darklordempeor.jobsdb.application.usecase.employer;

import com.darklordempeor.jobsdb.application.model.CompanyModels.*;
import com.darklordempeor.jobsdb.application.model.HiringModels.Page;
import com.darklordempeor.jobsdb.application.model.JobView;
import com.darklordempeor.jobsdb.application.port.CompanyPort;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.service.CompanyRules;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;

@Service
@Transactional(readOnly=true,isolation=Isolation.REPEATABLE_READ)
public class CompanyUseCase {
    private final CompanyPort companies;
    private final JobEnrichment enrichment;
    public CompanyUseCase(CompanyPort companies,JobEnrichment enrichment) {this.companies=companies;this.enrichment=enrichment;}
    public Page<Card> directory(String query,int page,int size) {
        String text=query==null?"":query.strip();if(text.length()>150)throw new DomainException("Company search must be within 150 characters");
        return companies.directory(text,Math.max(0,page),Math.max(1,Math.min(20,size)));
    }
    public PublicProfile profile(UUID id) {
        var value=companies.publicProfile(id);
        return new PublicProfile(value.id(),value.companyName(),CompanyRules.publicWebsite(value.website()),value.description(),value.location(),value.activeJobs());
    }
    public Page<JobView> jobs(UUID id,int page,int size) {
        companies.publicProfile(id);
        var result=companies.publicJobs(id,Math.max(0,page),Math.max(1,Math.min(8,size)));
        return new Page<>(enrichment.enrich(result.content()),result.totalElements(),result.totalPages(),result.page());
    }
    public FollowState state(UUID user,UUID id) {companies.publicProfile(id);return companies.followState(user,id);}
    @Transactional
    public FollowState follow(UUID user,UUID id,boolean alerts) {companies.publicProfile(id);return companies.follow(user,id,alerts);}
    @Transactional
    public void unfollow(UUID user,UUID id) {companies.unfollow(user,id);}
    public Page<Followed> following(UUID user,int page,int size) {return companies.following(user,Math.max(0,page),Math.max(1,Math.min(20,size)));}
}
