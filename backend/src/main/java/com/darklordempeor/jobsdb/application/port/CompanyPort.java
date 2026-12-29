package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.HiringModels.*;
import java.util.UUID;

public interface CompanyPort {
    Company company(UUID userId);
    Company saveCompany(Company company);
    Page<com.darklordempeor.jobsdb.application.model.CompanyModels.Card> directory(String query,int page,int size);
    com.darklordempeor.jobsdb.application.model.CompanyModels.PublicProfile publicProfile(UUID id);
    Page<com.darklordempeor.jobsdb.domain.model.Job> publicJobs(UUID id,int page,int size);
    com.darklordempeor.jobsdb.application.model.CompanyModels.FollowState followState(UUID user,UUID company);
    com.darklordempeor.jobsdb.application.model.CompanyModels.FollowState follow(UUID user,UUID company,boolean alerts);
    void unfollow(UUID user,UUID company);
    Page<com.darklordempeor.jobsdb.application.model.CompanyModels.Followed> following(UUID user,int page,int size);
    void publishFollowedJob(com.darklordempeor.jobsdb.domain.model.Job job);
}
