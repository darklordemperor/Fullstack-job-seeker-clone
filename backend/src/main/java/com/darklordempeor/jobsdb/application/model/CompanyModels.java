package com.darklordempeor.jobsdb.application.model;

import java.util.UUID;

public final class CompanyModels {
    private CompanyModels() {}
    public record Card(UUID id,String companyName,String location,long activeJobs) {}
    public record PublicProfile(UUID id,String companyName,String website,String description,String location,long activeJobs) {}
    public record FollowState(boolean following,boolean alertsEnabled) {}
    public record Followed(UUID id,String companyName,String location,long activeJobs,boolean available,boolean alertsEnabled) {}
}
