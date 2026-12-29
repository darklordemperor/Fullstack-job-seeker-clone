package com.darklordempeor.jobsdb.domain.model;

import com.darklordempeor.jobsdb.domain.exception.DomainException;
import java.util.Locale;

/** Shared normalized criteria for public results, saved results and publication matching. */
public record JobCriteria(String query, String location, Integer salaryMin, Integer salaryMax, String currency,
                          EmploymentType employmentType, WorkMode workMode, JobSort sort, Integer postedWithinDays) {
    public JobCriteria(String query, String location, Integer salaryMin, Integer salaryMax, String currency,
                       EmploymentType employmentType, WorkMode workMode, JobSort sort) {
        this(query, location, salaryMin, salaryMax, currency, employmentType, workMode, sort, null);
    }
    public JobCriteria {
        query = text(query); location = text(location); currency = text(currency).toUpperCase(Locale.ROOT);
        sort = sort == null ? JobSort.NEWEST : sort;
        if (postedWithinDays != null && postedWithinDays != 1 && postedWithinDays != 7 && postedWithinDays != 30)
            throw new DomainException("Posted within filter must be 1, 7, or 30 days");
        if (query.length() > 150 || location.length() > 100)
            throw new DomainException("Keep keywords within 150 characters and location within 100");
        if ((salaryMin != null && salaryMin < 0) || (salaryMax != null && salaryMax < 0)
            || (salaryMin != null && salaryMax != null && salaryMin > salaryMax))
            throw new DomainException("Salary range must be non-negative and minimum cannot exceed maximum");
        if (!currency.isEmpty() && !currency.matches("[A-Z]{3}"))
            throw new DomainException("Enter a three-letter salary currency");
        if (currency.isEmpty() && (salaryMin != null || salaryMax != null || sort == JobSort.SALARY_HIGH || sort == JobSort.SALARY_LOW))
            throw new DomainException("Salary filters and salary sorting require a three-letter currency code");
    }
    public boolean empty() {
        return query.isEmpty() && location.isEmpty() && salaryMin == null && salaryMax == null && currency.isEmpty() && employmentType == null && workMode == null;
    }
    private static String text(String value) { return value == null ? "" : value.strip(); }
}
