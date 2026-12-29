package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.usecase.employer.JobQueryUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import com.darklordempeor.jobsdb.interfaces.dto.response.JobResponse;
import com.darklordempeor.jobsdb.interfaces.dto.response.PagedResponse;
import com.darklordempeor.jobsdb.interfaces.mapper.JobResponseAssembler;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/jobs")
@io.swagger.v3.oas.annotations.security.SecurityRequirements
public class JobsController {
	private final JobQueryUseCase jobs;
	private final JobResponseAssembler mapper;

	public JobsController(JobQueryUseCase jobs, JobResponseAssembler mapper) {
		this.jobs = jobs;
		this.mapper = mapper;
	}

	@GetMapping
    @io.swagger.v3.oas.annotations.Operation(summary="Browse active jobs", description="Literal case-insensitive keyword/location; inclusive salary overlap and optional currency/employmentType/workMode. sort: NEWEST (default), OLDEST, SALARY_HIGH or SALARY_LOW. Salary bounds/sorting require currency; salary sorting uses advertised minimum with undisclosed minima last. Stable UUID tie-breaker; zero-based page, size 1..8. Invalid criteria return 400.")
	public ApiResponse<PagedResponse<JobResponse>> list(
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "8") int size,
			@RequestParam(required = false) String q,
			@RequestParam(required = false) String location,
            @RequestParam(required=false) Integer salaryMin,@RequestParam(required=false) Integer salaryMax,
            @RequestParam(required=false) String currency,
            @RequestParam(required=false) com.darklordempeor.jobsdb.domain.model.EmploymentType employmentType,
            @RequestParam(required=false) com.darklordempeor.jobsdb.domain.model.WorkMode workMode,
            @RequestParam(defaultValue="NEWEST") com.darklordempeor.jobsdb.domain.model.JobSort sort,
            @RequestParam(required=false) Integer postedWithinDays) {
		var result = jobs.browse(page, size,new com.darklordempeor.jobsdb.domain.model.JobCriteria(q,location,salaryMin,salaryMax,currency,employmentType,workMode,sort,postedWithinDays));
		return ApiResponse.success(new PagedResponse<>(mapper.toResponses(result.content()), result.totalElements(), result.totalPages(), result.page()), "Jobs loaded");
	}

	@GetMapping("/{id}")
    @io.swagger.v3.oas.annotations.Operation(summary="View an active job", description="Draft, closed and missing jobs return 404.")
	public ApiResponse<JobResponse> get(@PathVariable UUID id) {
		return ApiResponse.success(mapper.toResponse(jobs.find(id)), "Job loaded");
	}
}
