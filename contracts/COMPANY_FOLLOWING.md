# Public company profiles and following

Task 6 checkpoint, 2026-12-01. Java 21 / Spring Boot 4, Angular 21 / TypeScript and PostgreSQL 17 remain unchanged.

## Product flow

Anonymous visitors can browse `/companies?q=...&page=...`, open `/companies/:id`, inspect public company details and browse active jobs. Company names on job lists/details link to this profile. Candidate sign-in preserves the safe company return path. Navbar links expose the directory and the candidate's private `/job-seeker/following` page.

A public company must be an unbanned employer, have a nonempty company name and own at least one job with a recorded first publication. Draft-only accounts are hidden. Once previously published, a company remains visible with zero active jobs. Missing, banned or non-employer targets return 404 for both profile and job queries.

Only public identity, name, location, description, a sanitized HTTP(S) website and active-job count are returned. Public cards omit description/website. No account emails, contact details, follower identities or private candidate data are exposed. Legacy unsafe websites, embedded credentials and non-HTTP(S) schemes become an empty public link.

Following is candidate-only and private. The first follow checkbox defaults off and the API requires an explicit boolean. Repeated follow saves are idempotent. Alert changes apply to future first publications only; following or enabling alerts never sends existing jobs. Unfollow stops future company alerts and retains existing inbox history. The private following page redacts unavailable companies while allowing removal.

## API

All responses use the existing `ApiResponse<T>` envelope. Pages contain `content,totalElements,totalPages,page`; indices start at zero. Company IDs are employer UUIDs.

| Method | Path | Access / input |
|---|---|---|
| GET | `/api/companies` | Anonymous; literal case-insensitive name/location `q` up to 150 characters, page, size 1..20 (default 12); name/UUID order |
| GET | `/api/companies/{id}` | Anonymous; visibility gate above |
| GET | `/api/companies/{id}/jobs` | Anonymous; active jobs, newest/UUID order, size 1..8 (default 8) |
| GET | `/api/job-seeker/companies/{id}/follow` | Candidate; own `{following,alertsEnabled}` |
| PUT | same follow path | Candidate; `{alertsEnabled:false}` or true explicitly required; creates/updates own follow |
| DELETE | same follow path | Candidate; idempotent own removal, including unavailable targets |
| GET | `/api/job-seeker/following` | Candidate; own compact cards with `available,alertsEnabled`; page, size 1..20 |

Controllers contain OpenAPI operation descriptions. Existing role guards protect private routes and Spring Security protects private API prefixes. All browser-facing backend paths remain under `/api`; existing Nginx/proxy routing needs no new path.

## Storage and delivery

Flyway [V16](../backend/src/main/resources/db/migration/V16__company_following.sql) adds `company_follows` with candidate/company foreign keys, composite uniqueness and indexes for recipient fan-out and owner pagination. It extends the notification kind constraint with `COMPANY_JOB`. No implicit email channel or external delivery is introduced.

`SavedSearchPort.publishFirst` now returns whether the shared `job_publications` claim won. Only the winner invokes `CompanyPort.publishFollowedJob`, inside the existing job status transaction. Status, claim, saved-search sources and follower notifications therefore commit or roll back together.

Follower delivery is one set-based insert, limited to opted-in follows, unbanned candidate recipients and an unbanned employer with company identity. The unique recipient/event key is shared with saved-search matches: `job:<id>:published`. A user matching both gets one in-app notification; the saved-search `JOB_MATCH` insertion wins when both apply, otherwise a follower receives `COMPANY_JOB`. Following does not change an independently selected saved-search email preference. Republication does not repeat delivery.

UI stores distinguish profile, jobs and follow-state errors; an unknown follow state cannot be written. Session/route changes invalidate pending responses. Following-list mutations preserve data on failure, recover an emptied last page and display persisted checkbox state after a failed save.

## Verification

- Full Maven `verify`: **206 tests passed**, zero failures/errors/skips, including **64 PostgreSQL integration tests**, with JaCoCo business coverage gates passing. Only isolated `jobsdb_test` on PostgreSQL 17 was used.
- Company database tests cover draft/banned privacy, safe public fields/website, active-only jobs, authorization, explicit choice, owner isolation, unavailable removal, future opt-in, no backfill/republication, shared saved-search dedupe, transaction rollback and concurrent publication.
- Frontend full suite/coverage: **254 tests in 60 files passed**; architecture checks and production build passed. Current percentages are recorded in the coverage log below.
- Actual Chromium/WebKit acceptance: **8 passed**, at 390px and 1440px. Covers anonymous profile, sign-in return link, persistence, alerts off/on, notification-to-job navigation, private list, unfollow, directory empty state and partial-error retry.
- Shared-flow regression: **26 passed** in Chromium/WebKit for advanced search, saved-search alerts (four viewport sizes), sign-in/navigation, candidate apply/save, employer review/publishing and admin moderation.
- A failed-save checkbox defect was reproduced by an actual browser test before correction (`company-checkbox-before.log`); the same assertion passes in the eight-case suite after correction.
- Screenshots were captured for all four browser/viewport combinations; the desktop WebKit result was visually inspected for company content, follow controls and job cards. Horizontal overflow assertions pass.
- Company feature SMTP, deployment and new production containers were not exercised; this feature sends in-app notifications only. Existing account/saved-search email proof remains in its own contracts.

Local evidence: `backend/target/company-verification.log`, `frontend/tmp/flow-completion/company-{build,coverage,browser,regression}.log`; generated logs/reports/screenshots are untracked runtime outputs. Playwright's most recent run replaces its default report and screenshot directory; the separate captured logs preserve each run's results.

## Checkpoint file manifest

Edited **44 files** (+20 added, 24 modified, zero removed) for task 6. Paths below are relative to the repository root. This is the task-6 checkpoint, not the full dirty worktree; earlier feature manifests remain separate.

| File | Action | Purpose |
|---|---|---|
| [backend/src/main/java/com/darklordempeor/jobsdb/application/model/CompanyModels.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/model/CompanyModels.java) | added | Public and private company result records |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/port/CompanyPort.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/port/CompanyPort.java) | changed | Focused company queries and follower publication port |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/port/SavedSearchPort.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/port/SavedSearchPort.java) | changed | Return shared first-publication claim result |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/employer/CompanyUseCase.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/employer/CompanyUseCase.java) | added | Visibility, pagination and safe website orchestration |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/employer/EmployerUseCase.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/employer/EmployerUseCase.java) | changed | Follower fan-out joins first-publication transaction |
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/service/CompanyRules.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/service/CompanyRules.java) | added | Safe public HTTP(S) websites |
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/model/Notification.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/model/Notification.java) | changed | COMPANY_JOB notification kind |
| [backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcCompanyAdapter.java](../backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcCompanyAdapter.java) | changed | Public queries, private following and duplicate-safe notifications |
| [backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcSavedSearchAdapter.java](../backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcSavedSearchAdapter.java) | changed | Expose claim winner without changing saved-search policy |
| [backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/security/SecurityConfig.java](../backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/security/SecurityConfig.java) | changed | Anonymous company reads, existing private role boundary |
| [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/CompanyController.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/CompanyController.java) | added | Seven documented public/private endpoints |
| [backend/src/main/resources/db/migration/V16__company_following.sql](../backend/src/main/resources/db/migration/V16__company_following.sql) | added | Follow table/indexes and notification constraint |
| [backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/employer/CompanyUseCaseTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/employer/CompanyUseCaseTest.java) | added | Visibility, sanitation, pagination and unavailable removal |
| [backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/employer/EmployerUseCaseTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/employer/EmployerUseCaseTest.java) | changed | Fan-out only for shared claim winner |
| [backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/notification/NotificationPublisherTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/notification/NotificationPublisherTest.java) | changed | Interview-only enum test scope |
| [backend/src/test/java/com/darklordempeor/jobsdb/domain/service/CompanyRulesTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/domain/service/CompanyRulesTest.java) | added | Unsafe and valid website cases |
| [backend/src/test/java/com/darklordempeor/jobsdb/integration/CompanyIntegrationTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/integration/CompanyIntegrationTest.java) | added | Privacy, consent, dedupe, rollback and concurrent publication |
| [frontend/src/app/domain/company.model.ts](../frontend/src/app/domain/company.model.ts) | added | Company models |
| [frontend/src/app/domain/repositories/company.repository.port.ts](../frontend/src/app/domain/repositories/company.repository.port.ts) | added | Framework-free repository contract |
| [frontend/src/app/domain/notification.model.ts](../frontend/src/app/domain/notification.model.ts) | changed | Company alert kind |
| [frontend/src/app/data/company.repository.ts](../frontend/src/app/data/company.repository.ts) | added | Typed HTTP adapter |
| [frontend/src/app/data/company.repository.spec.ts](../frontend/src/app/data/company.repository.spec.ts) | added | HTTP paths, fields, empty results and errors |
| [frontend/src/app/core/di/repository.tokens.ts](../frontend/src/app/core/di/repository.tokens.ts) | changed | Company token |
| [frontend/src/app/core/di/repository.providers.ts](../frontend/src/app/core/di/repository.providers.ts) | changed | Company binding |
| [frontend/src/app/core/auth/login-destination.ts](../frontend/src/app/core/auth/login-destination.ts) | changed | Safe public company return paths |
| [frontend/src/app/core/auth/login-destination.spec.ts](../frontend/src/app/core/auth/login-destination.spec.ts) | changed | Company return URL regression |
| [frontend/src/app/core/layout/navbar/navbar.component.ts](../frontend/src/app/core/layout/navbar/navbar.component.ts) | changed | Company and following navigation |
| [frontend/src/app/features/companies/company.store.ts](../frontend/src/app/features/companies/company.store.ts) | added | Session-safe profile and follow workflow |
| [frontend/src/app/features/companies/company.component.ts](../frontend/src/app/features/companies/company.component.ts) | added | Public profile/jobs and explicit follow controls |
| [frontend/src/app/features/companies/companies.component.ts](../frontend/src/app/features/companies/companies.component.ts) | added | URL-based public directory |
| [frontend/src/app/features/companies/following.store.ts](../frontend/src/app/features/companies/following.store.ts) | added | Private pagination and mutations |
| [frontend/src/app/features/companies/following.component.ts](../frontend/src/app/features/companies/following.component.ts) | added | Private following UI and unavailable removal |
| [frontend/src/app/features/companies/company.store.spec.ts](../frontend/src/app/features/companies/company.store.spec.ts) | added | State, failure, disposal and pagination tests |
| [frontend/src/app/features/jobs/job-list/job-list.component.ts](../frontend/src/app/features/jobs/job-list/job-list.component.ts) | changed | Company profile links |
| [frontend/src/app/features/jobs/job-detail/job-detail.component.ts](../frontend/src/app/features/jobs/job-detail/job-detail.component.ts) | changed | Company profile link |
| [frontend/src/app/features/job-seeker/job-seeker.routes.ts](../frontend/src/app/features/job-seeker/job-seeker.routes.ts) | changed | Role-protected following route |
| [frontend/src/app/app.routes.ts](../frontend/src/app/app.routes.ts) | changed | Lazy public company routes |
| [frontend/e2e/company-workflows.spec.ts](../frontend/e2e/company-workflows.spec.ts) | added | Actual phone/desktop company acceptance and recovery |
| [README.md](../README.md) | changed | Viewer-facing routes, feature and V16 guide |
| [frontend/README.md](../frontend/README.md) | changed | Frontend structure and public/private route guide |
| [AGENTS.md](../AGENTS.md) | changed | Company contributor constraints |
| [contracts/README.md](../contracts/README.md) | changed | Company contract index |
| [contracts/FEATURE_ROADMAP.md](../contracts/FEATURE_ROADMAP.md) | changed | Task 6 checkpoint and remaining tasks |
| [contracts/COMPANY_FOLLOWING.md](../contracts/COMPANY_FOLLOWING.md) | added | Contract, verification and exact checkpoint manifest |

