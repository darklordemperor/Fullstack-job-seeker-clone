package com.darklordempeor.jobsdb.domain.model;
import java.time.Instant;
import java.util.UUID;
public record SavedSearch(UUID id, String name, String query, String location, Integer salaryMin,
        Integer salaryMax, String currency, boolean enabled, Instant createdAt, EmploymentType employmentType,WorkMode workMode,JobSort sort,
        boolean inAppEnabled,boolean emailEnabled,EmailFrequency emailFrequency,int version) {
    public SavedSearch(UUID id,String name,String query,String location,Integer salaryMin,Integer salaryMax,String currency,boolean enabled,Instant createdAt,EmploymentType type,WorkMode mode,JobSort sort) {
        this(id,name,query,location,salaryMin,salaryMax,currency,enabled,createdAt,type,mode,sort,true,false,EmailFrequency.IMMEDIATE,1);
    }
    public SavedSearch(UUID id,String name,String query,String location,Integer salaryMin,Integer salaryMax,String currency,boolean enabled,Instant createdAt) {
        this(id,name,query,location,salaryMin,salaryMax,currency,enabled,createdAt,null,null,JobSort.NEWEST);
    }
}
