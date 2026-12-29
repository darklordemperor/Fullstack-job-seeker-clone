package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.CompanyModels.*;
import com.darklordempeor.jobsdb.application.model.HiringModels.Page;
import com.darklordempeor.jobsdb.application.usecase.employer.CompanyUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.*;
import com.darklordempeor.jobsdb.interfaces.mapper.JobResponseAssembler;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.security.Principal;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

@RestController
@SecurityRequirement(name="bearer-jwt")
public class CompanyController {
    private final CompanyUseCase companies;
    private final JobResponseAssembler jobs;
    public CompanyController(CompanyUseCase companies,JobResponseAssembler jobs){this.companies=companies;this.jobs=jobs;}
    public record FollowRequest(@NotNull Boolean alertsEnabled) {}
    @GetMapping("/api/companies") @SecurityRequirements
    @Operation(summary="Browse public companies",description="Anonymous, literal case-insensitive name/location search q up to 150. Only unbanned employers with nonblank profiles and a previously published job. Compact cards, zero-based page, size 1..20; name and UUID order.")
    public ApiResponse<Page<Card>> directory(@RequestParam(required=false) String q,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="12") int size){return ApiResponse.success(companies.directory(q,page,size),"Companies loaded");}
    @GetMapping("/api/companies/{id}") @SecurityRequirements
    @Operation(summary="Public company profile",description="Public identity, website, description, location and active-job count only. Draft-only, banned, missing or non-employer companies return 404; no emails/followers exposed.")
    public ApiResponse<PublicProfile> profile(@PathVariable UUID id){return ApiResponse.success(companies.profile(id),"Company loaded");}
    @GetMapping("/api/companies/{id}/jobs") @SecurityRequirements
    @Operation(summary="Public company's active jobs",description="Same visibility gate as the profile. Active jobs only, newest first with UUID tie-breaker; page zero-based and size 1..8.")
    public ApiResponse<PagedResponse<JobResponse>> jobs(@PathVariable UUID id,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="8") int size){var result=companies.jobs(id,page,size);return ApiResponse.success(new PagedResponse<>(jobs.toResponses(result.content()),result.totalElements(),result.totalPages(),result.page()),"Company jobs loaded");}
    @GetMapping("/api/job-seeker/companies/{id}/follow")
    @Operation(summary="My company-follow state",description="Candidate only; returns own following/alertsEnabled booleans. No follower identities exposed.")
    public ApiResponse<FollowState> state(Principal p,@PathVariable UUID id){return ApiResponse.success(companies.state(user(p),id),"Follow state loaded");}
    @PutMapping("/api/job-seeker/companies/{id}/follow")
    @Operation(summary="Follow company or update my alert choice",description="Candidate only; explicit {alertsEnabled:boolean} required. Idempotent. In-app alerts only for future first publications; no historical backfill or external email.")
    public ApiResponse<FollowState> follow(Principal p,@PathVariable UUID id,@Valid @RequestBody FollowRequest request){return ApiResponse.success(companies.follow(user(p),id,request.alertsEnabled()),"Company followed");}
    @DeleteMapping("/api/job-seeker/companies/{id}/follow")
    @Operation(summary="Unfollow company",description="Candidate only; idempotent own removal, including unavailable companies. Existing notifications retained.")
    public ApiResponse<Void> unfollow(Principal p,@PathVariable UUID id){companies.unfollow(user(p),id);return ApiResponse.success(null,"Company unfollowed");}
    @GetMapping("/api/job-seeker/following")
    @Operation(summary="Companies I follow",description="Private owner-scoped page of compact cards and own alerts flag; size 1..20. Unavailable company details are redacted but remain removable.")
    public ApiResponse<Page<Followed>> following(Principal p,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="12") int size){return ApiResponse.success(companies.following(user(p),page,size),"Following loaded");}
    private UUID user(Principal p){return UUID.fromString(p.getName());}
}
