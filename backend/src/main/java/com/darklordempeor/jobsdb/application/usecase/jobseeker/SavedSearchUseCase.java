package com.darklordempeor.jobsdb.application.usecase.jobseeker;
import com.darklordempeor.jobsdb.application.model.*;
import com.darklordempeor.jobsdb.application.model.HiringModels.Page;
import com.darklordempeor.jobsdb.application.port.SavedSearchPort;
import com.darklordempeor.jobsdb.application.usecase.employer.JobEnrichment;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.model.SavedSearch;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;

@Service
@Transactional
public class SavedSearchUseCase {
    private final SavedSearchPort searches;
    private final JobEnrichment enrichment;
    private final com.darklordempeor.jobsdb.application.port.AccountSecurityPort accounts;
    public SavedSearchUseCase(SavedSearchPort searches, JobEnrichment enrichment,com.darklordempeor.jobsdb.application.port.AccountSecurityPort accounts) { this.searches=searches; this.enrichment=enrichment;this.accounts=accounts; }
    @Transactional(readOnly=true)
    public List<SavedSearch> list(UUID user) { return searches.list(user); }
    public SavedSearch create(UUID user, SavedSearchCommand input) {
        return searches.create(user,normalize(user,input));
    }
    public SavedSearch update(UUID user,UUID id,SavedSearchCommand input,int expectedVersion) {
        if(expectedVersion<1)throw new DomainException("A positive expectedVersion is required");
        return searches.update(user,id,normalize(user,input),expectedVersion);
    }
    private SavedSearchCommand normalize(UUID user,SavedSearchCommand input) {
        String name=text(input.name()), query=text(input.query()), location=text(input.location());
        if (name.isEmpty() || name.length()>80) throw new DomainException("Provide a name up to 80 characters");
        var criteria=new com.darklordempeor.jobsdb.domain.model.JobCriteria(query,location,input.salaryMin(),input.salaryMax(),input.currency(),input.employmentType(),input.workMode(),input.sort());
        if(criteria.empty()) throw new DomainException("Choose a keyword, location, salary, currency, employment type or work mode filter");
        if(input.emailEnabled()&&!accounts.status(user).verified())throw new DomainException("Verify your account email before enabling email alerts");
        return new SavedSearchCommand(name,criteria.query(),criteria.location(),criteria.salaryMin(),criteria.salaryMax(),criteria.currency(),criteria.employmentType(),criteria.workMode(),criteria.sort(),input.inAppEnabled(),input.emailEnabled(),input.emailFrequency());
    }
    public SavedSearch setEnabled(UUID user, UUID id, boolean enabled) { return searches.setEnabled(user,id,enabled); }
    public void delete(UUID user, UUID id) { searches.delete(user,id); }
    @Transactional(readOnly=true,isolation=Isolation.REPEATABLE_READ)
    public Page<JobView> matches(UUID user, UUID id, int page) {
        var result=searches.matches(user,id,Math.max(0,page),8);
        return new Page<>(enrichment.enrich(result.content()),result.totalElements(),result.totalPages(),result.page());
    }
    private String text(String value) { return value==null ? "" : value.strip(); }
}
