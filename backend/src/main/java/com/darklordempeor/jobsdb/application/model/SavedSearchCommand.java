package com.darklordempeor.jobsdb.application.model;
public record SavedSearchCommand(String name, String query, String location, Integer salaryMin,
        Integer salaryMax, String currency, com.darklordempeor.jobsdb.domain.model.EmploymentType employmentType,
        com.darklordempeor.jobsdb.domain.model.WorkMode workMode, com.darklordempeor.jobsdb.domain.model.JobSort sort,
        boolean inAppEnabled,boolean emailEnabled,com.darklordempeor.jobsdb.domain.model.EmailFrequency emailFrequency) {
    public SavedSearchCommand { sort=sort==null?com.darklordempeor.jobsdb.domain.model.JobSort.NEWEST:sort;emailFrequency=emailFrequency==null?com.darklordempeor.jobsdb.domain.model.EmailFrequency.IMMEDIATE:emailFrequency; }
    public SavedSearchCommand(String name,String query,String location,Integer salaryMin,Integer salaryMax,String currency,
        com.darklordempeor.jobsdb.domain.model.EmploymentType employmentType,com.darklordempeor.jobsdb.domain.model.WorkMode workMode,com.darklordempeor.jobsdb.domain.model.JobSort sort) {
        this(name,query,location,salaryMin,salaryMax,currency,employmentType,workMode,sort,true,false,com.darklordempeor.jobsdb.domain.model.EmailFrequency.IMMEDIATE);
    }
    public SavedSearchCommand(String name,String query,String location,Integer salaryMin,Integer salaryMax,String currency) {
        this(name,query,location,salaryMin,salaryMax,currency,null,null,com.darklordempeor.jobsdb.domain.model.JobSort.NEWEST);
    }
}
