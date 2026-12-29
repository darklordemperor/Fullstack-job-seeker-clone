# Opt-in candidate discovery

Task 7 checkpoint, 2026-12-01. Java 21 / Spring Boot 4, Angular 21 / TypeScript and PostgreSQL 17 remain the project stack.

## Flow and consent

Candidates use `/job-seeker/settings` to explicitly select **Allow employers to discover my profile** and save. The existing `discoverable` preference defaults false; existing saved choices remain intact. The settings screen describes the exact fields shared, asks candidates to check their own summary and explains that changes apply after saving. Failed saves report that the previous saved choice still applies; pending saves prevent overlapping edits.

Employers open **My account → Find candidates** (or mobile navigation) at `/employer/candidates`. Name/keyword, location and skill filters persist in the URL, combine with AND and support pagination. Results contain only safe cards. **View discovery profile** makes a new consent-checked detail request rather than displaying cached private profile data.

Disabling discovery and successfully saving removes the candidate from subsequent search and detail reads immediately. Every query also requires an unbanned `ROLE_JOB_SEEKER`. A former candidate ID returns 404 after revocation, ban or role change. Employer access itself remains protected by current account/role checks.

The browser clears former-session/query results and rejects stale pending responses. A 404 detail response removes the old card and clears any open profile. Window focus and the explicit refresh button reload current results. This is request-time revocation: there is no live push channel to erase an already-rendered result in an inactive browser, and consent withdrawal cannot recall information previously read or copied.

Discovery does not expose or grant access to private candidate profile/résumé endpoints. It sends no email, invitations or notifications.

## Safe projection

Both endpoints return the exact application-owned `DiscoveredCandidate` projection; they never serialize the full private `Profile`.

| Field | Policy |
|---|---|
| `id` | Candidate account UUID, used only for the protected discovery detail read |
| `displayName` | Saved display name; legacy empty names fall back to profile name, then “Candidate” |
| `location` | Profile location |
| `summary` | Candidate-authored plain text, at most 2,000 characters |
| `skills` | Up to 50 distinct skill names in stable name order |

Contact/account emails, phone, date of birth, nationality, avatar, salary, résumé URLs/bytes, employment/education/language/license history, applications and interviews are absent. A candidate can voluntarily type personal information into their summary; the consent text makes that self-authored sharing boundary explicit.

## API and query rules

Existing `ApiResponse<T>` envelopes are retained. Both reads require `ROLE_EMPLOYER` and return `Cache-Control: no-store`.

| Method | Path | Input / result |
|---|---|---|
| GET | `/api/employer/candidates` | `q,location,skill,page,size`; safe page `{content,totalElements,totalPages,page}` |
| GET | `/api/employer/candidates/{id}` | Fresh consent/ban/role-checked safe card; unavailable IDs return404 |

`q` matches display name, summary or any skill; `location` matches location and `skill` matches a skill name. All matching is literal, case-insensitive substring matching; percent and underscore have no wildcard meaning. Limits after whitespace stripping: q150, location180, skill120. Oversized filters return400, invalid integer parameters return400. Page is zero-based and clamped nonnegative; size is clamped1..20 (default12). Ordering is display name and UUID.

`CandidateDiscoveryUseCase` owns normalization and pagination, through `CandidateDiscoveryPort`. JDBC selects only the whitelisted fields, applies current consent/role/ban predicates to both count and row queries, and loads skill names within the page query. A repeatable-read transaction keeps count and page consistent for one request; the next request sees a completed opt-out. No in-memory consent/result cache is introduced.

Flyway [V17](../backend/src/main/resources/db/migration/V17__candidate_discovery_index.sql) adds a partial index for opted-in settings. It does not rewrite consent, introduce a new candidate table or change existing private profile data.

OpenAPI operation descriptions document permissions, limits, projection and revocation semantics.

## Verification

- Full Maven `verify`: **212 tests passed**, zero failures/errors/skips, including **68 PostgreSQL integration tests** on isolated `jobsdb_test`; JaCoCo business coverage gates pass.
- Discovery database tests cover default-off, explicit on/off, fresh direct reads, exact response fields, no contact/résumé leakage, role/ban/missing exclusions, literal combined filters, stable pagination, invalid input, no-store headers and OpenAPI projection. Additional legacy fixtures verify name fallbacks and 2,000-character/50-skill bounds.
- Frontend **263 tests in 62 files passed**, architecture checks, production build and V8 gates pass: statements76.04%, branches76.84%, functions60.94%, lines78.35%.
- Actual Chromium/WebKit acceptance: **8 passed**, at 390px and1440px. Candidate opt-in and opt-out are saved through the real UI in separate browser sessions; employer query/detail calls use the real API/database. Tests assert URL/reload, exact safe keys, private-field absence, stale-card removal, role guards, failure/retry/empty states, oversized-URL rejection and no horizontal overflow.
- Combined acceptance/regression: **26 passed** in Chromium/WebKit, including the eight discovery cases again, eight company-following cases and ten general hiring/auth/moderation cases. The new viewport/header assertions also pass.
- Desktop and phone WebKit full-page screenshots were inspected for filter/card/detail content. Full-page capture shows a sticky-header placement artifact at a scrolled phone position; the additional top-of-page viewport capture was inspected and shows the header and filters in place without overlap. Its header-position assertion passes in the combined regression run.
- The first SQL integration run reproduced a missing space between concatenated clauses; the adapter correction passes the same integration tests. One later legacy-fixture test incorrectly attempted an empty display name through validated settings; the fixture now seeds the legacy state directly without weakening validation.
- Discovery adds no external services, mail or new production dependencies. Deployment/container images and hosted CI were not run for this checkpoint.

Local evidence: `backend/target/discovery-{unit,integration,verification}.log`, `frontend/tmp/flow-completion/discovery-{build,coverage,browser,regression}.log`. Generated reports/logs/screenshots remain runtime artifacts; subsequent Playwright runs replace the default report directory.

## Checkpoint file manifest

Edited **30 files** (+18 added, 12 modified, zero removed) for task7. Paths are repository-relative. Earlier checkpoints and their manifests are preserved separately; this is not the full dirty worktree.

| File | Action | Purpose |
|---|---|---|
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/model/CandidateCriteria.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/model/CandidateCriteria.java) | added | Normalize and bound literal search filters |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/model/DiscoveredCandidate.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/model/DiscoveredCandidate.java) | added | Five-field safe discovery projection |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/port/CandidateDiscoveryPort.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/port/CandidateDiscoveryPort.java) | added | Focused discovery read contract |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/employer/CandidateDiscoveryUseCase.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/employer/CandidateDiscoveryUseCase.java) | added | Bound queries and pagination |
| [backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcCandidateDiscoveryAdapter.java](../backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcCandidateDiscoveryAdapter.java) | added | Current consent/ban/role filtering and batched safe reads |
| [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/CandidateDiscoveryController.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/CandidateDiscoveryController.java) | added | Employer-only no-store documented search/detail |
| [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/HiringController.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/HiringController.java) | changed | Document discovery consent semantics |
| [backend/src/main/resources/db/migration/V17__candidate_discovery_index.sql](../backend/src/main/resources/db/migration/V17__candidate_discovery_index.sql) | added | Partial opt-in index |
| [backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/employer/CandidateDiscoveryUseCaseTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/employer/CandidateDiscoveryUseCaseTest.java) | added | Filter/pagination rules and unavailable result |
| [backend/src/test/java/com/darklordempeor/jobsdb/integration/CandidateDiscoveryIntegrationTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/integration/CandidateDiscoveryIntegrationTest.java) | added | Consent, privacy, roles, filters, limits, bans and OpenAPI |
| [frontend/src/app/domain/candidate-discovery.model.ts](../frontend/src/app/domain/candidate-discovery.model.ts) | added | Safe models and filter shape |
| [frontend/src/app/domain/repositories/candidate-discovery.repository.port.ts](../frontend/src/app/domain/repositories/candidate-discovery.repository.port.ts) | added | Framework-free observable port |
| [frontend/src/app/data/candidate-discovery.repository.ts](../frontend/src/app/data/candidate-discovery.repository.ts) | added | Explicit query fields and fresh detail read |
| [frontend/src/app/data/candidate-discovery.repository.spec.ts](../frontend/src/app/data/candidate-discovery.repository.spec.ts) | added | HTTP contract, empty results and revoked access |
| [frontend/src/app/core/di/repository.tokens.ts](../frontend/src/app/core/di/repository.tokens.ts) | changed | Discovery injection token |
| [frontend/src/app/core/di/repository.providers.ts](../frontend/src/app/core/di/repository.providers.ts) | changed | Bind live discovery adapter |
| [frontend/src/app/features/employer/candidates/candidates.store.ts](../frontend/src/app/features/employer/candidates/candidates.store.ts) | added | Session-safe search/detail state and consent revocation |
| [frontend/src/app/features/employer/candidates/candidates.store.spec.ts](../frontend/src/app/features/employer/candidates/candidates.store.spec.ts) | added | Validation, stale responses, errors and private-state clearing |
| [frontend/src/app/features/employer/candidates/candidates.component.ts](../frontend/src/app/features/employer/candidates/candidates.component.ts) | added | URL filters, paged cards and safe details |
| [frontend/src/app/features/employer/employer.routes.ts](../frontend/src/app/features/employer/employer.routes.ts) | changed | Lazy role-protected discovery route |
| [frontend/src/app/core/layout/navbar/navbar.component.ts](../frontend/src/app/core/layout/navbar/navbar.component.ts) | changed | Employer discovery navigation |
| [frontend/src/app/features/job-seeker/settings/settings.component.ts](../frontend/src/app/features/job-seeker/settings/settings.component.ts) | changed | Explicit consent explanation, persistence feedback and pending guard |
| [frontend/src/app/features/job-seeker/settings/settings.component.spec.ts](../frontend/src/app/features/job-seeker/settings/settings.component.spec.ts) | changed | Deterministic locale and failed-save consent feedback |
| [frontend/e2e/candidate-discovery-workflows.spec.ts](../frontend/e2e/candidate-discovery-workflows.spec.ts) | added | Real cross-session consent and failure/role workflows |
| [README.md](../README.md) | changed | Feature, API, route and V17 guide |
| [frontend/README.md](../frontend/README.md) | changed | Discovery source/route and behavior guide |
| [AGENTS.md](../AGENTS.md) | changed | Safe-field/current-consent contributor constraints |
| [contracts/README.md](../contracts/README.md) | changed | Contract index |
| [contracts/FEATURE_ROADMAP.md](../contracts/FEATURE_ROADMAP.md) | changed | Task 7 status and verification checkpoint |
| [contracts/CANDIDATE_DISCOVERY.md](../contracts/CANDIDATE_DISCOVERY.md) | added | Contract, evidence boundaries and exact file manifest |

