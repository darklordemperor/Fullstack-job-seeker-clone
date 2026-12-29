package com.darklordempeor.jobsdb.application.model;

public record JobCommand(
        String title,
        String description,
        String location,
        Integer salaryMin,
        Integer salaryMax,
        String salaryCurrency,
        com.darklordempeor.jobsdb.domain.model.EmploymentType employmentType,
        com.darklordempeor.jobsdb.domain.model.WorkMode workMode) {
    public JobCommand(String title,String description,String location,Integer salaryMin,Integer salaryMax,String salaryCurrency) {
        this(title,description,location,salaryMin,salaryMax,salaryCurrency,null,null);
    }
}
