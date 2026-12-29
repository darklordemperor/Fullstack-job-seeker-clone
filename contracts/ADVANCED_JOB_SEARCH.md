# Advanced job search

Flyway V14 adds optional `employment_type` and `work_mode` to jobs and saved searches, plus stored saved-result `sort`. Existing job attributes remain null; this migration does not infer arrangements, republish jobs or backfill notifications. PostgreSQL 17 remains the target.

## Stored job attributes

Employer create/edit requests accept `employmentType` (`FULL_TIME`, `PART_TIME`, `CONTRACT`, `INTERNSHIP`, `TEMPORARY`) and `workMode` (`ON_SITE`, `HYBRID`, `REMOTE`). Both are optional; null means not specified. They appear in owned/public job responses and survive publication, closure and reopening. The editor shows both controls and salary currency; public lists/details display readable EN/TH labels.

Job write requests still contain title, description, location and salary fields. The frontend write mapper allows only these fields plus the two arrangements, excluding response IDs, ownership, status and enrichment. Publication remains a separate status operation. Ordinary editing retains the current job status.

## Public query

`GET /api/jobs` accepts these query parameters and returns the existing `ApiResponse<PagedResponse<JobResponse>>` envelope:

| Parameter | Meaning |
|---|---|
| `q` | Trimmed, literal case-insensitive title/description substring; maximum 150 characters |
| `location` | Trimmed literal substring; maximum 100 characters |
| `salaryMin`, `salaryMax` | Inclusive overlapping advertised range, optional non-negative 32-bit integers; minimum cannot exceed maximum |
| `currency` | Optional three-letter code, normalized uppercase; filters independently, required with any salary bound or salary sort |
| `employmentType`, `workMode` | Exact optional enum match; jobs with unspecified values do not match an explicit filter |
| `sort` | `NEWEST` (default), `OLDEST`, `SALARY_HIGH`, `SALARY_LOW` |
| `page`, `size` | Zero-based page clamped at zero; size clamped to 1–8 |

`%` and `_` are literal characters, not SQL wildcards. A minimum salary criterion needs the job's advertised maximum; a maximum criterion needs its minimum. Missing required bounds do not match. There is no currency conversion or inferred undisclosed salary. Salary sort uses the advertised **minimum**, places missing minima last, then newest date and UUID. Date sorts use UUID to break ties. Only active jobs are returned; drafts and closed jobs remain hidden. All sort SQL comes from an enum whitelist; user-supplied values are bound parameters.

Example: `/api/jobs?q=Java&location=Bangkok&salaryMin=50000&salaryMax=80000&currency=THB&employmentType=FULL_TIME&workMode=REMOTE&sort=SALARY_HIGH`.

Invalid enums, malformed bounds, reversed/negative ranges, unsupported currency syntax, oversized text or salary criteria/sort without currency return 400. Public access remains anonymous. Count and result queries run in one repeatable-read transaction so their pagination metadata uses the same database snapshot.

## URL and saved-search parity

The job filter form validates before changing the URL. All criteria and sort are encoded in the URL; paging retains them, new searches reset the page, and clearing removes them. URL parsing rejects invalid options visibly rather than silently broadening results. Browser reload/back/forward restore the controls and query. Advanced controls can be expanded in a bounded scrolling panel on small screens.

“Save this search & create alerts” carries every criterion and sort to the candidate workspace. Saved inputs/results add optional `employmentType`, `workMode`, `sort` to the original fields. A name and at least one actual criterion are required; sort alone is not a criterion. A currency-only or arrangement-only search is valid. Explicit currency remains a filter without salary bounds, unlike the original V9 normalization that discarded it. Empty currency means any currency only when salary bounds/sort do not require one.

Saved-result sorting uses the stored enum. Duplicate matching criteria ignore display name and sort; changing only the sort does not create another saved search. The existing 20-search owner cap remains serialized. Subsequent [V15 saved-search preferences](SAVED_SEARCH_PREFERENCES.md) adds versioned editing and explicit channel/frequency controls.

`JobCriteria` supplies the normalized framework-free rules. `JobSearchSql.MATCH` is reused by the public repository, current saved results and transactional first-publication notification delivery. Thus arrangement/currency/range filters used on screen also determine new-job alerts. Matching several saved searches still yields one in-app alert per candidate/job. Paused/banned recipients are excluded; creating/resuming searches, editing active jobs or republishing never backfills notifications.

## Database and query ownership

Jobs and saved searches use checked varchar arrangement columns rather than inferred defaults. Saved searches default sort to NEWEST and require currency for salary sorting. The criteria uniqueness index includes normalized arrangements and currency, excluding sort/name. Partial active-job indexes support arrangement/date and currency/minimum/date access; this change does not claim a measured production speedup or a particular planner choice for every filter combination.

JPA continues to own job writes/domain mapping; JDBC search reads share the literal predicate with saved-alert SQL. Application/domain code contains no JDBC or HTTP DTO dependencies. `ApiCommandMapper` maps validated job and saved-search requests. Existing architecture checks remain in force.

## Verification checkpoint

- Backend: 189 tests passed, including 53 isolated PostgreSQL integration tests; Maven verify and business coverage gates passed. `SearchIntegrationTest` covers literal special characters, inclusive overlap, currency-scoped sorts, pagination, unknown attributes, private saved ownership, result/alert parity, duplicates/republication and invalid inputs.
- Frontend: 240 tests passed across 58 files; architecture and V8 coverage gates passed (statements 76.55%, branches 78.20%, functions 60.54%, lines 78.77%). Public URL/range/currency rules, saved-search validation and explicit request mapping have tests. Final production build passed.
- `advanced-search-workflows.spec.ts`: **8 passed** in Chromium/WebKit at 390px and 1440px. It exercises actual employer editor persistence, public filters, reload, saved prefill/results/alerts, invalid-URL handling and currency validation. The mobile run first reproduced a sticky expanded filter panel blocking the save-search link; expanded filters now scroll with the page, and the same interaction passes on both engines. Native select tests use their accessible combobox names.
- Existing regression: **34 passed** in Chromium/WebKit across the general hiring, six-flow completion and saved-search suites (including four saved-search viewport sizes). This preserves prior registration names, safe return URLs, recoverable publication/editing, administrative closure, private application notes and duplicate-safe/pause-resume alerts. The saved-search salary test now explicitly selects THB because a blank currency is intentionally any currency.
- Markdown links/fences and `git diff --check` passed. The 57-file manifest below was checked against this continuation's modified files. Local logs are retained under ignored `backend/target/advanced-search-*.log` and `frontend/tmp/flow-completion/advanced-search-*.log`.
- Existing application database, deployment and hosted CI have not been changed. Test fixtures are written only to isolated `jobsdb_test`.

## Checkpoint file manifest

Edited **57 files** (+14 added, 43 modified, 0 removed) for task 4. This is the search checkpoint only; it preserves earlier account/withdrawal and six-flow changes. No commit, push or deployment was performed.

| File | Action | Purpose |
|---|---|---|
| [AGENTS.md](../AGENTS.md) | Modified | Align current search routes, field ownership, contracts or roadmap status with the source. |
| [README.md](../README.md) | Modified | Align current search routes, field ownership, contracts or roadmap status with the source. |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/model/JobCommand.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/model/JobCommand.java) | Modified | Extend the existing typed model, command, DTO or response mapping for advanced criteria and arrangements. |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/model/SavedSearchCommand.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/model/SavedSearchCommand.java) | Modified | Extend the existing typed model, command, DTO or response mapping for advanced criteria and arrangements. |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/admin/AdminUseCase.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/admin/AdminUseCase.java) | Modified | Preserve job arrangements when moderating closure. |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/employer/EmployerUseCase.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/employer/EmployerUseCase.java) | Modified | Persist arrangements on create/edit and preserve them through status changes. |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/employer/JobQueryUseCase.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/employer/JobQueryUseCase.java) | Modified | Return advanced pages and matching counts from a repeatable-read snapshot. |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/jobseeker/SavedSearchUseCase.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/jobseeker/SavedSearchUseCase.java) | Modified | Reuse shared criteria and persist arrangement/currency/sort preferences with name validation. |
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/model/Job.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/model/Job.java) | Modified | Map optional stored employment/work arrangements without inventing legacy values. |
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/model/SavedSearch.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/model/SavedSearch.java) | Modified | Extend the existing typed model, command, DTO or response mapping for advanced criteria and arrangements. |
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/repository/JobRepository.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/repository/JobRepository.java) | Modified | Add typed advanced search and counts through the existing repository boundary. |
| [backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcSavedSearchAdapter.java](../backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcSavedSearchAdapter.java) | Modified | Store extended criteria and use the same predicate for current results and future alerts. |
| [backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JobRepositoryAdapter.java](../backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JobRepositoryAdapter.java) | Modified | Add typed advanced search and counts through the existing repository boundary. |
| [backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/entity/JobEntity.java](../backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/entity/JobEntity.java) | Modified | Map optional stored employment/work arrangements without inventing legacy values. |
| [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/dto/request/JobRequest.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/dto/request/JobRequest.java) | Modified | Extend the existing typed model, command, DTO or response mapping for advanced criteria and arrangements. |
| [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/dto/request/SavedSearchRequest.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/dto/request/SavedSearchRequest.java) | Modified | Extend the existing typed model, command, DTO or response mapping for advanced criteria and arrangements. |
| [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/dto/response/JobResponse.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/dto/response/JobResponse.java) | Modified | Extend the existing typed model, command, DTO or response mapping for advanced criteria and arrangements. |
| [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/mapper/JobMapper.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/mapper/JobMapper.java) | Modified | Extend the existing typed model, command, DTO or response mapping for advanced criteria and arrangements. |
| [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/mapper/JobResponseAssembler.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/mapper/JobResponseAssembler.java) | Modified | Extend the existing typed model, command, DTO or response mapping for advanced criteria and arrangements. |
| [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/JobsController.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/JobsController.java) | Modified | Extend the existing typed model, command, DTO or response mapping for advanced criteria and arrangements. |
| [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/SavedSearchController.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/SavedSearchController.java) | Modified | Extend the existing typed model, command, DTO or response mapping for advanced criteria and arrangements. |
| [backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/employer/JobQueryUseCaseTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/employer/JobQueryUseCaseTest.java) | Modified | Verify normalized rules, transport, ownership, duplicate handling, result/alert parity or existing flow regression. |
| [backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/jobseeker/SavedSearchUseCaseTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/jobseeker/SavedSearchUseCaseTest.java) | Modified | Verify normalized rules, transport, ownership, duplicate handling, result/alert parity or existing flow regression. |
| [backend/src/test/java/com/darklordempeor/jobsdb/integration/HiringIntegrationTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/integration/HiringIntegrationTest.java) | Modified | Verify normalized rules, transport, ownership, duplicate handling, result/alert parity or existing flow regression. |
| [contracts/README.md](../contracts/README.md) | Modified | Align current search routes, field ownership, contracts or roadmap status with the source. |
| [contracts/SAVED_SEARCHES.md](../contracts/SAVED_SEARCHES.md) | Modified | Align current search routes, field ownership, contracts or roadmap status with the source. |
| [frontend/README.md](../frontend/README.md) | Modified | Align current search routes, field ownership, contracts or roadmap status with the source. |
| [frontend/e2e/saved-search-workflows.spec.ts](../frontend/e2e/saved-search-workflows.spec.ts) | Modified | Verify normalized rules, transport, ownership, duplicate handling, result/alert parity or existing flow regression. |
| [frontend/src/app/data/employer.repository.ts](../frontend/src/app/data/employer.repository.ts) | Modified | Carry advanced fields through explicit request mapping or HTTP query parameters. |
| [frontend/src/app/data/job.repository.ts](../frontend/src/app/data/job.repository.ts) | Modified | Carry advanced fields through explicit request mapping or HTTP query parameters. |
| [frontend/src/app/data/mappers/saved-search.mapper.ts](../frontend/src/app/data/mappers/saved-search.mapper.ts) | Modified | Carry advanced fields through explicit request mapping or HTTP query parameters. |
| [frontend/src/app/data/repositories.spec.ts](../frontend/src/app/data/repositories.spec.ts) | Modified | Verify normalized rules, transport, ownership, duplicate handling, result/alert parity or existing flow regression. |
| [frontend/src/app/data/saved-search.repository.spec.ts](../frontend/src/app/data/saved-search.repository.spec.ts) | Modified | Verify normalized rules, transport, ownership, duplicate handling, result/alert parity or existing flow regression. |
| [frontend/src/app/domain/job.model.ts](../frontend/src/app/domain/job.model.ts) | Modified | Extend the existing typed model, command, DTO or response mapping for advanced criteria and arrangements. |
| [frontend/src/app/domain/saved-search.model.ts](../frontend/src/app/domain/saved-search.model.ts) | Modified | Extend the existing typed model, command, DTO or response mapping for advanced criteria and arrangements. |
| [frontend/src/app/domain/saved-search.rules.spec.ts](../frontend/src/app/domain/saved-search.rules.spec.ts) | Modified | Verify normalized rules, transport, ownership, duplicate handling, result/alert parity or existing flow regression. |
| [frontend/src/app/domain/saved-search.rules.ts](../frontend/src/app/domain/saved-search.rules.ts) | Modified | Extend the existing typed model, command, DTO or response mapping for advanced criteria and arrangements. |
| [frontend/src/app/features/employer/post-job/post-job.component.ts](../frontend/src/app/features/employer/post-job/post-job.component.ts) | Modified | Edit/load salary currency and optional job arrangements. |
| [frontend/src/app/features/job-seeker/saved-searches/saved-searches.component.ts](../frontend/src/app/features/job-seeker/saved-searches/saved-searches.component.ts) | Modified | Prefill every public criterion, display arrangements/sort and retain current matching controls. |
| [frontend/src/app/features/jobs/job-detail/job-detail.component.ts](../frontend/src/app/features/jobs/job-detail/job-detail.component.ts) | Modified | Display actual arrangement values with readable EN/TH labels. |
| [frontend/src/app/features/jobs/job-list/job-filter/job-filter.component.ts](../frontend/src/app/features/jobs/job-list/job-filter/job-filter.component.ts) | Modified | Add validated advanced controls and let expanded filters scroll so mobile result links remain reachable. |
| [frontend/src/app/features/jobs/job-list/job-list.component.ts](../frontend/src/app/features/jobs/job-list/job-list.component.ts) | Modified | Preserve filters in URL/paging/saved links and visibly reject invalid URL options. |
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/model/EmploymentType.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/model/EmploymentType.java) | Added | Define the supported stored/query enums and the sort allowlist. |
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/model/JobCriteria.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/model/JobCriteria.java) | Added | Share normalized literal criteria, range/currency validation and URL handling. |
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/model/JobSort.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/model/JobSort.java) | Added | Define the supported stored/query enums and the sort allowlist. |
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/model/WorkMode.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/model/WorkMode.java) | Added | Define the supported stored/query enums and the sort allowlist. |
| [backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JobSearchSql.java](../backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JobSearchSql.java) | Added | Share bound matching predicates and whitelisted ordering between public/saved results and first-publication delivery. |
| [backend/src/main/resources/db/migration/V14__advanced_job_search.sql](../backend/src/main/resources/db/migration/V14__advanced_job_search.sql) | Added | Add checked nullable arrangements and saved sort; extend criteria uniqueness and active-job indexes without inferred data. |
| [backend/src/test/java/com/darklordempeor/jobsdb/domain/model/JobCriteriaTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/domain/model/JobCriteriaTest.java) | Added | Verify normalized rules, transport, ownership, duplicate handling, result/alert parity or existing flow regression. |
| [backend/src/test/java/com/darklordempeor/jobsdb/integration/SearchIntegrationTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/integration/SearchIntegrationTest.java) | Added | Verify normalized rules, transport, ownership, duplicate handling, result/alert parity or existing flow regression. |
| [contracts/ADVANCED_JOB_SEARCH.md](../contracts/ADVANCED_JOB_SEARCH.md) | Added | Document matching, migration, compatibility, verification and this exact file manifest. |
| [contracts/FEATURE_ROADMAP.md](../contracts/FEATURE_ROADMAP.md) | Modified | Align current search routes, field ownership, contracts or roadmap status with the source. |
| [frontend/e2e/advanced-search-workflows.spec.ts](../frontend/e2e/advanced-search-workflows.spec.ts) | Added | Verify normalized rules, transport, ownership, duplicate handling, result/alert parity or existing flow regression. |
| [frontend/src/app/data/mappers/job.mapper.ts](../frontend/src/app/data/mappers/job.mapper.ts) | Added | Carry advanced fields through explicit request mapping or HTTP query parameters. |
| [frontend/src/app/domain/job-search.rules.spec.ts](../frontend/src/app/domain/job-search.rules.spec.ts) | Added | Verify normalized rules, transport, ownership, duplicate handling, result/alert parity or existing flow regression. |
| [frontend/src/app/domain/job-search.rules.ts](../frontend/src/app/domain/job-search.rules.ts) | Added | Share normalized literal criteria, range/currency validation and URL handling. |
| [frontend/src/app/shared/ui/job-arrangement-fields.component.ts](../frontend/src/app/shared/ui/job-arrangement-fields.component.ts) | Added | Provide reusable typed EN/TH arrangement controls and labels. |

