package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.DiscoveredCandidate;
import com.darklordempeor.jobsdb.application.model.HiringModels.Page;
import com.darklordempeor.jobsdb.application.usecase.employer.CandidateDiscoveryUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/employer/candidates")
@SecurityRequirement(name = "bearer-jwt")
public class CandidateDiscoveryController {
    private final CandidateDiscoveryUseCase candidates;
    public CandidateDiscoveryController(CandidateDiscoveryUseCase candidates) { this.candidates = candidates; }
    @GetMapping
    @Operation(summary="Search opted-in candidates",description="ROLE_EMPLOYER only; current discoverable consent and unbanned candidate role required. Literal case-insensitive q (name/summary/skills, max150), location (max180), skill (max120); filters combine with AND. Stable display-name/UUID order, page zero-based, size1..20 (default12). Returns only id/displayName/location/summary(max2000)/skill names(max50); no contact, résumé, salary, birth date, work/education history or application details. No-store; no historical consent cache.")
    public ResponseEntity<ApiResponse<Page<DiscoveredCandidate>>> search(@RequestParam(required=false) String q,@RequestParam(required=false) String location,@RequestParam(required=false) String skill,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="12") int size) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(ApiResponse.success(candidates.search(q,location,skill,page,size),"Candidates loaded"));
    }
    @GetMapping("/{id}")
    @Operation(summary="Read current discoverable candidate card",description="ROLE_EMPLOYER only; same safe projection and fresh consent/ban check as search. Opted-out, banned, missing and non-candidate IDs return404. No private contact or résumé access is granted. No-store.")
    public ResponseEntity<ApiResponse<DiscoveredCandidate>> find(@PathVariable UUID id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(ApiResponse.success(candidates.find(id),"Candidate loaded"));
    }
}
