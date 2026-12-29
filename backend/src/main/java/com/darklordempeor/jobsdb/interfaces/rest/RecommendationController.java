package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.usecase.jobseeker.RecommendationUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.*;
import com.darklordempeor.jobsdb.interfaces.mapper.JobResponseAssembler;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.security.Principal;
import java.util.List;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@SecurityRequirement(name="bearer-jwt")
public class RecommendationController {
    private final RecommendationUseCase recommendations;
    private final JobResponseAssembler jobs;
    public RecommendationController(RecommendationUseCase recommendations,JobResponseAssembler jobs) {this.recommendations=recommendations;this.jobs=jobs;}
    public record RecommendedJobResponse(JobResponse job,List<String> matchedSkills,boolean locationMatch,boolean salaryMatch,int score) {}
    public record RecommendationResponse(boolean enabled,boolean hasCriteria,PagedResponse<RecommendedJobResponse> jobs) {}
    @GetMapping("/api/job-seeker/recommendations")
    @Operation(summary="My explainable job recommendations",description="ROLE_JOB_SEEKER, own saved recommendation opt-in only. Disabled or no usable profile criteria yields an explicit empty result. Active jobs from unbanned employers only; already-applied jobs excluded. Profile skill keywords match literal case-insensitive title/description substrings, location uses literal substring, salary uses inclusive overlap in the same currency with required advertised bounds. Score:10 per distinct matched skill (max5),25 location,25 salary; positive scores only, score/newest/UUID ordering. Reasons are returned as matchedSkills/locationMatch/salaryMatch. Score is a rule total, not a probability. Page zero-based, size1..20 default8; no-store, no email or discovery requirement.")
    public ResponseEntity<ApiResponse<RecommendationResponse>> recommend(Principal principal,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="8") int size) {
        var result=recommendations.recommend(UUID.fromString(principal.getName()),page,size);var rows=result.jobs();
        var content=rows.content().stream().map(item->new RecommendedJobResponse(jobs.toResponse(item.job()),item.matchedSkills(),item.locationMatch(),item.salaryMatch(),item.score())).toList();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(ApiResponse.success(new RecommendationResponse(result.enabled(),result.hasCriteria(),new PagedResponse<>(content,rows.totalElements(),rows.totalPages(),rows.page())),"Recommendations loaded"));
    }
}
