# Flow completion — 2026-11-29

This change completes six gaps identified by source review. It adds no dependency or schema migration and does not modify existing accounts with guessed names.

## Completed flows

| Gap | Result |
| --- | --- |
| Registration loses the entered name | Candidate/company profiles are initialized in the registration transaction, using the trimmed name (maximum 160 characters). A profile-write failure rolls back the account. |
| Repeat submission or publication failure creates extra drafts | Component-scoped JobEditorStore guards pending writes and retains the committed ID before publication. Retry updates/publishes the same draft. The edit URL allows reload and recovery. |
| Employer has an update API without an edit UI | Manage jobs links to /employer/jobs/:id/edit. A new owner-only read endpoint loads drafts, active and closed jobs. Ordinary edits preserve status. |
| Industry input cannot be persisted | The unsupported input and request field are removed from the form. No industry schema is introduced. |
| Login loses the requested job/protected page | Login and registration retain a safe internal returnUrl, restricted by role. No automatic application is submitted. |
| Admin closure API has no UI | /admin/jobs provides paginated summaries, confirmation, error/retry states and protected closure. Missing job IDs now return 404 instead of success. |

Controllers still delegate to use cases, HTTP adapters remain in frontend data/, and repository tokens bind the implementations. Administrative list responses expose only job summaries. User saves flush before JDBC profile initialization so foreign keys observe the newly created user within the same transaction.

Keyboard verification also reproduced WebKit's default skipping of ordinary links on this Windows host in a minimal HTML page. The existing skip link now has explicit `tabindex="0"`, making it the first Tab stop on both tested engines. The job editor keeps its return link after the form so the first Tab after skipping reaches the job-title field.

## Verification

- Before implementation, the registration-name database regression failed (empty name); three frontend regression cases failed for duplicate creation, publication recovery and lost return URL.
- Backend: Maven verify against isolated PostgreSQL 17.12, database jobsdb_test on loopback port 55439 — **140 tests passed, 0 skipped**, including **40 database integration tests**. JaCoCo business coverage gates passed.
- Frontend: **219 tests passed across 54 files**. Architecture checks and production build passed. V8 coverage gates passed (statements 76.77%, branches 78.17%, functions 61.83%, lines 78.46%).
- Browser workflow regression: **80 passed** in Chromium and WebKit, including the 16 new flow cases at phone/desktop sizes and keyboard checks at three sizes. The run uses the real isolated API/database, with deliberate interception only for tested failure/delay cases.
- Responsive verification: **6 passed** in Chromium for employer/admin routes at 390×844, 1024×768 and 1440×900 (42 route visits, including owned-job editing and admin job moderation). No document overflow or page errors were detected. The full 14-viewport matrix was not rerun.
- Markdown link/fence checks, the 52-file manifest comparison and git diff --check passed.
- Local browser logs, JSON reports and editor/moderation screenshots are retained under ignored frontend/tmp/flow-completion/. Backend verification output is under ignored backend/target/flow-verification.log. The isolated PostgreSQL test container is stopped after verification; application services and data are not changed.
- Hosted CI, deployment, Firefox and physical-device verification are outside this local run.

Reproduce using the isolated database safeguards in [Testing](TESTING.md). Configure TEST_DATABASE_URL, TEST_DATABASE_USER and TEST_DATABASE_PASSWORD without committing credentials, then run Maven verify, frontend test:coverage/build and the Playwright workflow tests. Never point fixture-writing tests at the application database.

Creation and publication remain two HTTP operations. Recovery covers a known committed draft and pending double submissions; an ambiguous network failure during creation does not provide server-side idempotency. Existing interview, saved-search, résumé, scorecard and notification behavior remains governed by its separate contract.

## Changed-file manifest

Edited 52 files. Paths are relative to the repository root.

- [AGENTS.md](../AGENTS.md)
- [README.md](../README.md)
- [backend/src/main/java/com/darklordempeor/jobsdb/application/model/HiringModels.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/model/HiringModels.java)
- [backend/src/main/java/com/darklordempeor/jobsdb/application/port/AdminQueryPort.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/port/AdminQueryPort.java)
- [backend/src/main/java/com/darklordempeor/jobsdb/application/port/JobSeekerProfilePort.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/port/JobSeekerProfilePort.java)
- [backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/admin/AdminUseCase.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/admin/AdminUseCase.java)
- [backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/auth/AuthUseCase.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/auth/AuthUseCase.java)
- [backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/employer/EmployerUseCase.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/employer/EmployerUseCase.java)
- [backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcAdminQueryAdapter.java](../backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcAdminQueryAdapter.java)
- [backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcJobSeekerProfileAdapter.java](../backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcJobSeekerProfileAdapter.java)
- [backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/UserRepositoryAdapter.java](../backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/UserRepositoryAdapter.java)
- [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/dto/request/RegisterRequest.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/dto/request/RegisterRequest.java)
- [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/AdminController.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/AdminController.java)
- [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/EmployerController.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/EmployerController.java)
- [backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/admin/AdminUseCaseTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/admin/AdminUseCaseTest.java)
- [backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/auth/AuthUseCaseTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/auth/AuthUseCaseTest.java)
- [backend/src/test/java/com/darklordempeor/jobsdb/integration/HiringIntegrationTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/integration/HiringIntegrationTest.java)
- [contracts/FLOW_COMPLETION.md](../contracts/FLOW_COMPLETION.md)
- [contracts/HIRING_WORKFLOWS.md](../contracts/HIRING_WORKFLOWS.md)
- [contracts/README.md](../contracts/README.md)
- [contracts/TESTING.md](../contracts/TESTING.md)
- [frontend/README.md](../frontend/README.md)
- [frontend/src/app/app.html](../frontend/src/app/app.html)
- [frontend/e2e/accessibility-workflows.spec.ts](../frontend/e2e/accessibility-workflows.spec.ts)
- [frontend/e2e/flow-completion-workflows.spec.ts](../frontend/e2e/flow-completion-workflows.spec.ts)
- [frontend/e2e/responsive.spec.ts](../frontend/e2e/responsive.spec.ts)
- [frontend/src/app/core/auth/auth.guard.spec.ts](../frontend/src/app/core/auth/auth.guard.spec.ts)
- [frontend/src/app/core/auth/auth.guard.ts](../frontend/src/app/core/auth/auth.guard.ts)
- [frontend/src/app/core/auth/auth.store.spec.ts](../frontend/src/app/core/auth/auth.store.spec.ts)
- [frontend/src/app/core/auth/auth.store.ts](../frontend/src/app/core/auth/auth.store.ts)
- [frontend/src/app/core/auth/login-destination.spec.ts](../frontend/src/app/core/auth/login-destination.spec.ts)
- [frontend/src/app/core/auth/login-destination.ts](../frontend/src/app/core/auth/login-destination.ts)
- [frontend/src/app/core/layout/navbar/navbar.component.ts](../frontend/src/app/core/layout/navbar/navbar.component.ts)
- [frontend/src/app/data/admin.repository.ts](../frontend/src/app/data/admin.repository.ts)
- [frontend/src/app/data/employer.repository.ts](../frontend/src/app/data/employer.repository.ts)
- [frontend/src/app/data/repositories.spec.ts](../frontend/src/app/data/repositories.spec.ts)
- [frontend/src/app/domain/admin.model.ts](../frontend/src/app/domain/admin.model.ts)
- [frontend/src/app/domain/repositories/admin.repository.port.ts](../frontend/src/app/domain/repositories/admin.repository.port.ts)
- [frontend/src/app/domain/repositories/employer.repository.port.ts](../frontend/src/app/domain/repositories/employer.repository.port.ts)
- [frontend/src/app/features/admin/admin.routes.ts](../frontend/src/app/features/admin/admin.routes.ts)
- [frontend/src/app/features/admin/jobs/jobs.component.ts](../frontend/src/app/features/admin/jobs/jobs.component.ts)
- [frontend/src/app/features/admin/jobs/jobs.store.spec.ts](../frontend/src/app/features/admin/jobs/jobs.store.spec.ts)
- [frontend/src/app/features/admin/jobs/jobs.store.ts](../frontend/src/app/features/admin/jobs/jobs.store.ts)
- [frontend/src/app/features/auth/login/login.component.ts](../frontend/src/app/features/auth/login/login.component.ts)
- [frontend/src/app/features/auth/register-employer/register-employer.component.ts](../frontend/src/app/features/auth/register-employer/register-employer.component.ts)
- [frontend/src/app/features/auth/register-job-seeker/register-job-seeker.component.ts](../frontend/src/app/features/auth/register-job-seeker/register-job-seeker.component.ts)
- [frontend/src/app/features/employer/employer.routes.ts](../frontend/src/app/features/employer/employer.routes.ts)
- [frontend/src/app/features/employer/manage-jobs/manage-jobs.component.ts](../frontend/src/app/features/employer/manage-jobs/manage-jobs.component.ts)
- [frontend/src/app/features/employer/post-job/job-editor.store.ts](../frontend/src/app/features/employer/post-job/job-editor.store.ts)
- [frontend/src/app/features/employer/post-job/post-job.component.spec.ts](../frontend/src/app/features/employer/post-job/post-job.component.spec.ts)
- [frontend/src/app/features/employer/post-job/post-job.component.ts](../frontend/src/app/features/employer/post-job/post-job.component.ts)
- [frontend/src/app/features/jobs/job-actions.component.ts](../frontend/src/app/features/jobs/job-actions.component.ts)

