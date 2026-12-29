# Explainable job recommendations

Task 8 checkpoint, 2026-12-01. Java 21 / Spring Boot 4, Angular 21 / TypeScript and PostgreSQL 17 remain unchanged. This feature reads existing profile/settings/job/application data and requires no new Flyway migration.

## Product flow and preferences

Candidates open `/job-seeker/recommendations` from their account/mobile navigation or settings. **Show personalized job recommendations** is a separate saved opt-in from discovery; it defaults off and does not expose a candidate to employers. Saving it off yields an explicitly disabled empty response on subsequent reads.

Recommendations use the candidate's current saved skills, location and expected salary. An enabled account without usable criteria gets an explicit profile-completion state, rather than random results. An enabled account with criteria but no eligible positive match gets a different empty state with profile/search links.

Cards show job/company links, advertised salary, matched evidence and a **rule score**, and reuse the existing apply/save component. After an application, refreshing excludes that job. Editing a profile and refreshing recomputes matching; window focus also reloads. Session/route changes invalidate stale pending responses. Errors remain retryable errors and never return sample recommendations. Empty final pages recover to the last available page.

This feature sends no email or notifications and adds no external recommendation/AI provider. Already-rendered data is refreshed on the next read/focus; no streaming channel is introduced.

## Matching and ranking

The project has no structured per-job skill list, so skill evidence comes from literal keywords in job title/description. These are transparent text rules, not semantic extraction or inferred employer requirements.

| Evidence | Exact rule | Points |
|---|---|---|
| Skills | Normalize saved skill names by stripping whitespace/lowercasing, remove empty/null/duplicate names; at most100 usable names. Count each distinct literal case-insensitive substring found in title or description once | 10 per matching keyword, capped at5 keywords /50 points |
| Location | Nonempty normalized profile location occurs as a literal case-insensitive substring of the job location | 25 |
| Salary | A nonnegative, correctly ordered expected range with at least one bound and a three-letter currency; same job currency, inclusive overlap, and each advertised bound needed for that comparison must exist | 25 |

Salary comparisons are `job.salaryMax >= profile.salaryMin` when the expected minimum exists and `job.salaryMin <= profile.salaryMax` when the expected maximum exists. This supports minimum-only or maximum-only expectations without inventing an unknown advertised bound. Different currencies never contribute salary points; there is no currency conversion. Invalid legacy salary criteria contribute no salary evidence.

`RecommendationRules` owns the score constants used by SQL ranking and returned domain evidence. Total score is0..100; only positive scores appear. The UI displays the matching keywords and flags, explains weights and substring matching, and states that the score is not a hiring probability. A salary-only positive match can appear and is described as such.

Eligible jobs must be ACTIVE, owned by an unbanned employer with `ROLE_EMPLOYER`, and have no existing application from this candidate. Draft/closed jobs, banned/non-employer owners and already-applied jobs are excluded. Withdrawn applications remain applications and are excluded too. Positive matches rank by score descending, creation time descending and UUID; count/page use one repeatable-read request snapshot.

## API and architecture

`GET /api/job-seeker/recommendations?page=0&size=8` requires `ROLE_JOB_SEEKER`; the candidate identity comes only from the authenticated principal. No caller-supplied profile/account ID is accepted. Size clamps1..20, page clamps nonnegative; malformed integer parameters return400. Responses use `ApiResponse<T>` and `Cache-Control: no-store`.

The data shape is:

```text
{
  enabled: boolean,
  hasCriteria: boolean,
  jobs: {
    content: [{
      job: existing public JobResponse,
      matchedSkills: string[],
      locationMatch: boolean,
      salaryMatch: boolean,
      score: number
    }],
    totalElements, totalPages, page
  }
}
```

When disabled, both flags are false and jobs are empty; private criteria are not exposed. When enabled without criteria, enabled is true and hasCriteria false. A valid zero-match profile has both flags true and an empty page.

`RecommendationUseCase` handles preference/cold-start/pagination and batched `JobEnrichment`. `RecommendationPort` keeps persistence separate. The JDBC adapter selects only the fields needed for criteria, calculates evidence/rank in PostgreSQL, and returns only the requested page; it does not load every active job into Java memory. The controller maps application results to HTTP response records and documents the rules in OpenAPI. Frontend models/port remain framework-free; DI binds the live HTTP repository.

No candidate contact, résumé, submitted snapshot or private hiring feedback is returned by the recommendation endpoint. Existing public job fields remain unchanged.

## Verification

- Full Maven `verify`: **223 tests passed**, zero failures/errors/skips, including **72 PostgreSQL integration tests** on isolated `jobsdb_test`; JaCoCo business coverage gates pass. The final strengthened fixture-isolation run is recorded in the log below.
- Domain/use-case tests cover normalized/deduplicated/bounded skills, invalid/one-sided salary ranges, score caps/contributions, independent opt-out, cold start, page bounds and batched evidence enrichment.
- Four real database tests cover exact scores/ranking/pagination, current opt-in/profile, own scope without discovery, empty results, active/closed/draft/applied/banned exclusions, same-currency inclusive and one-sided salary comparisons, missing bounds, literal percent/underscore keywords, no-store headers, role validation and OpenAPI rules.
- Frontend **270 tests in64 files passed**, architecture checks, production build and V8 gates pass: statements75.88%, branches76.69%, functions60.80%, lines78.27%.
- Actual Chromium/WebKit acceptance: **8 passed**, at390px and1440px. Covers explicit UI opt-in/off, persisted preferences, evidence/70-vs35 scoring, wrong-currency salary omission, closed/draft absence, save/apply, applied-job removal, profile recomputation, cold-start and error/retry/role states.
- Combined recommendation/discovery/general hiring regression: **26 passed** in Chromium/WebKit, including all eight recommendation cases again, eight discovery cases and ten authentication/application/publishing/moderation cases.
- Phone and desktop WebKit viewport screenshots were inspected for navigation, responsive cards, score/reason text and apply/save controls; horizontal-overflow assertions pass.
- An additional run after browser acceptance exposed test-fixture cross-contamination: both suites used the same test currency. Integration fixtures now use their own three-letter test code and close only this integration suite's historical job fixtures in the isolated database. Exact ranking/count assertions remain unchanged.
- No deployment, production-container rebuild or hosted CI was run.

Local evidence: `backend/target/recommendation-{unit,integration,verification}.log`, `frontend/tmp/flow-completion/recommendation-{build,coverage,browser,regression}.log`. Logs/reports/screenshots remain generated runtime outputs; the latest Playwright run replaces its default report directory.

## Checkpoint file manifest

Edited **33 files** (+20 added, 13 modified, zero removed) for task8. Paths are repository-relative. Earlier manifests and their distinct verification boundaries remain preserved; this is not the entire dirty worktree.

| File | Action | Purpose |
|---|---|---|
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/model/RecommendationProfile.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/model/RecommendationProfile.java) | added | Normalize usable profile matching criteria and salary readiness |
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/service/RecommendationRules.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/service/RecommendationRules.java) | added | Framework-free shared score weights and cap |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/model/RecommendationModels.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/model/RecommendationModels.java) | added | Preference, evidence and result models |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/port/RecommendationPort.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/port/RecommendationPort.java) | added | Focused private recommendation read port |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/jobseeker/RecommendationUseCase.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/jobseeker/RecommendationUseCase.java) | added | Opt-in/cold-start rules and batched page enrichment |
| [backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcRecommendationAdapter.java](../backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcRecommendationAdapter.java) | added | Current-profile evidence, SQL ranking/pagination and exclusions |
| [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/RecommendationController.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/RecommendationController.java) | added | Owned no-store documented recommendation endpoint |
| [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/HiringController.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/HiringController.java) | changed | Document independent recommendation opt-in and no email |
| [backend/src/test/java/com/darklordempeor/jobsdb/domain/model/RecommendationProfileTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/domain/model/RecommendationProfileTest.java) | added | Normalize/dedupe/bounds and valid/invalid salary readiness |
| [backend/src/test/java/com/darklordempeor/jobsdb/domain/service/RecommendationRulesTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/domain/service/RecommendationRulesTest.java) | added | Score contributions, negative input and cap |
| [backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/jobseeker/RecommendationUseCaseTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/jobseeker/RecommendationUseCaseTest.java) | added | Opt-out/cold-start, page bounds and evidence enrichment |
| [backend/src/test/java/com/darklordempeor/jobsdb/integration/RecommendationIntegrationTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/integration/RecommendationIntegrationTest.java) | added | Live score/order, ownership, exclusions, literal match and salary bounds |
| [frontend/src/app/domain/recommendation.model.ts](../frontend/src/app/domain/recommendation.model.ts) | added | Typed recommendations and evidence |
| [frontend/src/app/domain/repositories/recommendation.repository.port.ts](../frontend/src/app/domain/repositories/recommendation.repository.port.ts) | added | Framework-free observable repository contract |
| [frontend/src/app/data/recommendation.repository.ts](../frontend/src/app/data/recommendation.repository.ts) | added | Explicit owned paged HTTP query |
| [frontend/src/app/data/recommendation.repository.spec.ts](../frontend/src/app/data/recommendation.repository.spec.ts) | added | Query, empty result and failure contract |
| [frontend/src/app/core/di/repository.tokens.ts](../frontend/src/app/core/di/repository.tokens.ts) | changed | Recommendation token |
| [frontend/src/app/core/di/repository.providers.ts](../frontend/src/app/core/di/repository.providers.ts) | changed | Live recommendation binding |
| [frontend/src/app/features/job-seeker/recommendations/recommendations.store.ts](../frontend/src/app/features/job-seeker/recommendations/recommendations.store.ts) | added | Private-session safe result state and page recovery |
| [frontend/src/app/features/job-seeker/recommendations/recommendations.store.spec.ts](../frontend/src/app/features/job-seeker/recommendations/recommendations.store.spec.ts) | added | Consent/cold-start/error/stale-result tests |
| [frontend/src/app/features/job-seeker/recommendations/recommendations.component.ts](../frontend/src/app/features/job-seeker/recommendations/recommendations.component.ts) | added | Reasons, rule scores, preferences/profile links and apply/save |
| [frontend/src/app/features/job-seeker/job-seeker.routes.ts](../frontend/src/app/features/job-seeker/job-seeker.routes.ts) | changed | Role-protected lazy recommendation page |
| [frontend/src/app/core/layout/navbar/navbar.component.ts](../frontend/src/app/core/layout/navbar/navbar.component.ts) | changed | Candidate recommendation navigation |
| [frontend/src/app/features/job-seeker/settings/settings.component.ts](../frontend/src/app/features/job-seeker/settings/settings.component.ts) | changed | Explicit in-app preference and recommendation page link |
| [frontend/src/app/features/job-seeker/settings/settings.component.spec.ts](../frontend/src/app/features/job-seeker/settings/settings.component.spec.ts) | changed | Provide routing for new settings link |
| [frontend/e2e/recommendation-workflows.spec.ts](../frontend/e2e/recommendation-workflows.spec.ts) | added | Actual opt-in/reasons/actions/refresh and role/error/cold-start flows |
| [README.md](../README.md) | changed | Source tree, route, API and feature guide |
| [frontend/README.md](../frontend/README.md) | changed | Recommendation route and private behavior guide |
| [AGENTS.md](../AGENTS.md) | changed | Matching, score and consent contributor constraints |
| [contracts/README.md](../contracts/README.md) | changed | Recommendation contract index |
| [contracts/HIRING_WORKFLOWS.md](../contracts/HIRING_WORKFLOWS.md) | changed | Current independent discovery/recommendation behavior |
| [contracts/FEATURE_ROADMAP.md](../contracts/FEATURE_ROADMAP.md) | changed | Task 8 status, current checkpoint and remaining scope |
| [contracts/JOB_RECOMMENDATIONS.md](../contracts/JOB_RECOMMENDATIONS.md) | added | Rules, API, verification and exact checkpoint manifest |

