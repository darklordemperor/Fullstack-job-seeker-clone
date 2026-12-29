package com.darklordempeor.jobsdb.interfaces.dto.request;
import jakarta.validation.constraints.*;
import io.swagger.v3.oas.annotations.media.Schema;
public record SavedSearchRequest(
    @NotBlank @Size(max=80) @Schema(example="Bangkok Java roles") String name,
    @Size(max=150) @Schema(example="Java",description="Literal case-insensitive substring in title or description") String query,
    @Size(max=100) @Schema(example="Bangkok") String location,
    @PositiveOrZero @Schema(example="50000",description="Minimum overlapping advertised salary; inclusive") Integer salaryMin,
    @PositiveOrZero @Schema(example="100000",description="Maximum overlapping advertised salary; inclusive") Integer salaryMax,
    @Size(max=3) @Schema(example="THB",description="Required with salary bounds/sorting; also filters currency independently") String currency,
    com.darklordempeor.jobsdb.domain.model.EmploymentType employmentType,
    com.darklordempeor.jobsdb.domain.model.WorkMode workMode,
    com.darklordempeor.jobsdb.domain.model.JobSort sort,
    @Schema(description="Explicit in-app channel choice; omitted legacy enable-alert requests retain true") Boolean inAppEnabled,
    @Schema(description="Email opt-in, default false; account email must be verified") Boolean emailEnabled,
    @Schema(description="Email only: IMMEDIATE, DAILY (next UTC midnight), WEEKLY (next Monday UTC midnight)") com.darklordempeor.jobsdb.domain.model.EmailFrequency emailFrequency) {
    public SavedSearchRequest {
        inAppEnabled=inAppEnabled==null?true:inAppEnabled;
        emailEnabled=emailEnabled==null?false:emailEnabled;
        emailFrequency=emailFrequency==null?com.darklordempeor.jobsdb.domain.model.EmailFrequency.IMMEDIATE:emailFrequency;
    }
}
