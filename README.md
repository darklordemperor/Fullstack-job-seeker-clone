# JobsDB Clone

A full-stack JobsDB-style job marketplace with separate workflows for job seekers, employers, and administrators. The repository is a single monorepo with a Spring Boot API, an Angular web app, shared contract notes, and Docker Compose orchestration for local PostgreSQL, pgAdmin, backend, frontend, and uploaded profile images.

See the [frontend guide](frontend/README.md) for Angular development and the [contract index](contracts/README.md) for feature specifications, architecture and verification guides.

The web interface supports English and Thai across public search, candidate workspaces, employer hiring tools and administration. Switching language preserves current form input; dates, numeric presentation, statuses and system feedback follow the selection. Names and user-written content keep their original text. See [Thai localization](contracts/THAI_LOCALIZATION.md) for formatting, fallback behavior and verification, and the [ten-feature roadmap](contracts/FEATURE_ROADMAP.md) for the complete feature checklist.

## Repository Map

```text
Fullstack-job-seeker-clone/
|-- backend/                 Spring Boot 4 REST API
|   |-- src/main/java/...     Clean Architecture application code
|   |-- src/main/resources/   application.yml and Flyway migrations
|   |-- src/test/java/...     unit, slice, architecture and database integration tests
|   `-- pom.xml              Maven build
|-- frontend/                Angular 21 web app
|   |-- src/app/             routes, features, data repositories, domain models
|   |-- e2e/                 Playwright workflows and responsive matrix
|   |-- public/              static public assets
|   |-- nginx.conf           production reverse proxy and SPA routing
|   `-- package.json         npm scripts and dependencies
|-- contracts/               API contracts, architecture and dated verification reports
|-- .github/workflows/        backend, frontend, browser and container verification
|-- docker-compose.yml       production-like local stack
|-- docker-compose.dev.yml   hot-reload development overrides
|-- docker-compose.verify.yml isolated production-container verification overrides
|-- .env.example             safe local environment template
|-- AGENTS.md                repository guidance for coding agents
|-- CLAUDE.md                Claude Code entry point; defers to AGENTS.md
`-- README.md
```

Keep framework files inside their owning app folder. The root is reserved for orchestration, shared documentation, and repo-level configuration.

## Backend Structure

Package root: `com.darklordempeor.jobsdb`

```text
backend/src/main/java/com/darklordempeor/jobsdb/
|-- JobsdbApplication.java
|-- domain/
|   |-- model/               pure domain models and enums
|   |-- repository/          repository ports
|   |-- service/             domain services
|   `-- exception/           domain exceptions
|-- application/
|   |-- model/               commands, results, hiring projections and snapshots
|   |-- port/                focused persistence, password, token and storage contracts
|   `-- usecase/             auth, admin, employer, job-seeker, interview, messaging and notification workflows
|-- infrastructure/
|   |-- persistence/
|   |   |-- entity/          JPA entities
|   |   |-- repository/      Spring Data JPA repositories
|   |   `-- adapter/         JPA/JDBC adapters for repository and application ports
|   |-- security/            stateless JWT, Spring Security, Swagger config
|   |-- storage/             local profile-image storage and upload resources
|   `-- email/               SMTP email adapter
`-- interfaces/
    |-- rest/                thin REST controllers
    |-- dto/                 request and response DTOs
    |-- mapper/              MapStruct mappers
    `-- advice/              global exception handling
```

Runtime resources:

```text
backend/src/main/resources/
|-- application.yml          local and docker profile configuration
`-- db/migration/
    |-- V1__init_schema.sql
    |-- V2__seed_admin.sql
    |-- V3__reset_seed_admin_password.sql
    |-- V4__profile_fields_certifications_and_seed_jobs.sql
    |-- V5__hiring_workflows.sql
    |-- V6__interview_scheduling.sql
    |-- V7__interview_lifecycle.sql
    |-- V8__in_app_notifications.sql
    |-- V9__saved_searches.sql
    |-- V10__private_resume_versions.sql
    |-- V11__interview_scorecards.sql
    |-- V12__account_security_and_mail_outbox.sql
    |-- V13__application_withdrawal.sql
    |-- V14__advanced_job_search.sql
    |-- V15__saved_search_preferences_and_email.sql
    |-- V16__company_following.sql
    |-- V17__candidate_discovery_index.sql
    |-- V18__application_messaging.sql
    |-- V19__job_offers.sql
    |-- V20__job_screening_questions.sql
    |-- V21__employer_teams.sql
    |-- V22__job_expiration.sql
    |-- V23__applicant_tags_and_notes.sql
    |-- V24__candidate_portfolio_links.sql
    |-- V25__job_templates.sql
    |-- V26__saved_job_notes.sql
    |-- V27__company_highlights.sql
    |-- V28__notification_preferences.sql
    |-- V29__performance_indexes.sql
    |-- V30__job_reports.sql
    |-- V31__company_reviews.sql
    `-- V32__platform_announcements.sql
```

Private résumé bytes are stored in PostgreSQL through `ResumePort`; `/uploads/**` serves profile images only. Hiring analytics reads the existing schema and adds no migration.

Backend source dependencies (arrows point toward the dependency):

```mermaid
flowchart TB
    subgraph Interfaces["interfaces"]
        Rest["REST controllers"]
        Dto["request/response DTOs"]
        Mapper["MapStruct mappers"]
        Advice["exception advice"]
    end

    subgraph Application["application"]
        UseCases["use cases"]
        AppPorts["application ports"]
    end

    subgraph Domain["domain"]
        Models["domain models"]
        DomainServices["domain services"]
        RepoPorts["repository ports"]
        Exceptions["domain exceptions"]
    end

    subgraph Infrastructure["infrastructure"]
        Entities["JPA entities"]
        JpaRepos["Spring Data repositories"]
        Adapters["persistence adapters"]
        Security["JWT and security"]
        Storage["profile-image storage"]
        Email["email adapter"]
    end

    Rest --> UseCases
    Dto --> Rest
    Rest --> Mapper
    Advice --> Rest
    UseCases --> DomainServices
    UseCases --> AppPorts
    UseCases --> RepoPorts
    DomainServices --> Models
    Adapters --> RepoPorts
    Adapters --> AppPorts
    Security --> AppPorts
    Storage --> AppPorts
    Email --> AppPorts
    Adapters --> JpaRepos
    JpaRepos --> Entities
```

Backend request flow:

```mermaid
flowchart LR
    Client["HTTP client"] --> Controller["interfaces/rest<br/>thin controller"]
    Controller --> UseCase["application/usecase<br/>orchestration"]
    UseCase --> Domain["domain<br/>models, services, ports"]
    Domain --> Adapter["infrastructure adapter"]
    Adapter --> Boundary["JPA, storage,<br/>email, or JWT boundary"]
```

Controllers validate HTTP DTOs and map them to application-owned commands. Use cases return application results; response mappers perform no database access. Domain models stay Spring-free, JPA entities stay separate from domain models, and schema changes are owned by Flyway. API responses use the shared `ApiResponse<T>` envelope. The request-flow arrows above show runtime calls through ports; infrastructure implements those ports and depends inward.

This is a pragmatic Clean Architecture: backend use cases retain Spring service/transaction annotations, while domain models, application commands/results, and ports remain framework-free. See [the architecture guide](contracts/CLEAN_ARCHITECTURE.md) for concrete request flows, changed files, and automated boundary checks.

## Frontend Structure

```text
frontend/src/app/
|-- app.routes.ts            top-level lazy route configuration
|-- app.config.ts            app providers and HTTP interceptor setup
|-- core/
|   |-- di/                  repository tokens, live adapter bindings and use-case factories
|   |-- auth/                auth service, SignalStore, and role guard
|   |-- http/                functional JWT and error interceptors
|   |-- i18n/                EN/TH catalogs, preference service and locale presentation pipes
|   |-- notifications/       session-scoped inbox state and unread badge
|   `-- layout/              shell, navbar, sidebar, and footer
|-- application/use-cases/   framework-independent workflow logic
|-- data/                    HTTP repository implementations, wire DTOs and request mappers
|-- domain/                  models, transition rules and repository interfaces
|-- features/
|   |-- home/                public landing/search entry
|   |-- auth/                login, registration, verification and password recovery/security
|   |-- jobs/                public job list, filters, and details
|   |-- companies/           public directory/profile/jobs and private candidate follows
|   |-- job-seeker/          profile/work history, avatars, résumés, saved jobs/searches, recommendations, applications and settings
|   |-- employer/            dashboard, opt-in candidate discovery, analytics, jobs, applicants, scorecards, settings
|   |-- interviews/          shared candidate/employer schedules, outcomes and history
|   |-- messages/            shared participant-scoped application conversations and retry drafts
|   |-- notifications/       private inbox, unread filtering and record links
|   `-- admin/               dashboard, users, bans, application moderation
`-- shared/
    |-- pipes/               display formatting pipes
    `-- ui/                  reusable standalone UI components
```

Frontend route schematic:

```mermaid
flowchart TD
    Root["/"] --> Home["home"]
    Root --> Jobs["jobs"]
    Jobs --> JobDetail["jobs/:id"]
    Root --> Companies["companies"]
    Companies --> CompanyDetail["companies/:id"]

    Root --> Auth["auth"]
    Auth --> Login["login"]
    Auth --> RegisterSeeker["register-job-seeker"]
    Auth --> RegisterEmployer["register-employer"]

    Root --> Notifications["notifications<br/>authenticated users"]

    Root --> Seeker["job-seeker<br/>ROLE_JOB_SEEKER"]
    Seeker --> SeekerProfile["profile"]
    Seeker --> SeekerApplications["my-applications"]
    Seeker --> SeekerSavedJobs["saved-jobs"]
    Seeker --> SeekerSavedSearches["saved-searches"]
    Seeker --> SeekerFollowing["following"]
    Seeker --> SeekerRecommendations["recommendations"]
    Seeker --> SeekerMessages["messages?applicationId=..."]
    Seeker --> SeekerResumes["resumes"]
    Seeker --> SeekerInterviews["interviews"]
    Seeker --> SeekerSettings["settings"]

    Root --> Employer["employer<br/>ROLE_EMPLOYER"]
    Employer --> EmployerDashboard["dashboard"]
    Employer --> EmployerAnalytics["analytics"]
    Employer --> Candidates["candidates<br/>opt-in discovery"]
    Employer --> EmployerMessages["messages?applicationId=..."]
    Employer --> PostJob["post-job"]
    Employer --> ManageJobs["manage-jobs"]
    Employer --> EditJob["jobs/:id/edit"]
    Employer --> Applicants["applicants/:id"]
    Employer --> EmployerInterviews["interviews"]
    Employer --> EmployerScorecard["interviews/:id/scorecard"]
    Employer --> EmployerSettings["settings"]

    Root --> Admin["admin<br/>ROLE_ADMIN"]
    Admin --> AdminDashboard["dashboard"]
    Admin --> Users["users"]
    Admin --> AdminJobs["jobs"]
    Admin --> AdminApplications["applications"]
```

Angular code uses standalone components, lazy feature routes, NgRx SignalStore, functional HTTP interceptors, strict TypeScript, and Tailwind CSS 4. Data access belongs in `frontend/src/app/data/`; shared TypeScript shapes belong in `frontend/src/app/domain/`.

Features inject repository tokens instead of concrete HTTP classes. `app.config.ts` installs the bindings from `core/di/repository.providers.ts`. The applicant screen delegates loading and saving to `ApplicantsStore`, which calls `ReviewApplicantUseCase` for transition rules. Simple queries can use repository contracts directly without an extra forwarding use case. Contracts use RxJS observables but have no Angular imports.

```mermaid
flowchart LR
    Component["Applicant component"] --> Store["ApplicantsStore"]
    Store --> UseCase["ReviewApplicantUseCase"]
    UseCase --> Port["EmployerRepositoryPort"]
    Adapter["HTTP EmployerRepository"] -. implements .-> Port
    Composition["core/di bindings"] --> Adapter
    Adapter --> API["Spring REST API"]
```

`npm run check:architecture` checks frontend imports and runs automatically before tests/builds. Backend `ArchitectureTest` checks layer boundaries during `./mvnw test`. These source checks supplement behavior and integration tests.

## Features

### Public And Authentication

- Browse active jobs with pagination, keyword/location, salary/currency, employment type and work-mode filters; sort by date or advertised minimum salary.
- View public job detail pages.
- Register as a job seeker or employer.
- Registration saves the entered candidate/company name in the corresponding profile in the same transaction. Sign-in and registration preserve a safe, role-appropriate return URL.
- Log in with stateless access tokens, single-use refresh-token rotation, and logout revocation.
- Search from the home page and share job filters through URL query parameters.
- Live API failures show errors; sample data is never substituted for a failed request. Optional sample mode is disabled by default.

### Job Seeker

- Browse a paginated saved-jobs shortlist, remove saved jobs, and see closed/unavailable states.
- Edit profile details including personal information, location, summary, expected salary, resume URL, skills, work experience, education, languages, and licences or certifications.
- Upload a JPG or PNG profile image up to 5 MB. The backend crops and resizes it to a `256 x 256` PNG.
- Apply to active jobs, save/unsave jobs, and follow a paginated application history.
- Preserve the profile details submitted with each application, even after later profile edits.
- Manage up to ten private PDF résumé versions (5 MiB each), select one for future applications and retain the exact submitted PDF. Referenced versions cannot be deleted.
- Save/edit up to twenty searches with all public criteria and result order. Choose in-app alerts or verified-email delivery (immediate, daily or weekly), with pause/resume and no historical backfill.
- Accept or decline interview proposals, cancel meetings, view schedule history and download confirmed meetings as calendar files.
- Save contact and opt-in preferences. Profile discovery defaults off; explicitly enable it to share only display name, location, summary and skill names with employers. Saving it off withdraws discovery access.
- Enable private in-app job recommendations based on saved skill keywords, location and same-currency salary overlap. Cards explain the rule score; closed, banned-employer and already-applied jobs are excluded. See [Job recommendations](contracts/JOB_RECOMMENDATIONS.md).
- Exchange private plain-text messages with the job employer from an application. Conversations have paged history, explicit read controls and safe retries; terminal applications keep read-only history. See [Application messaging](contracts/APPLICATION_MESSAGING.md).

### Employer

- Edit company profile settings.
- Search opted-in candidates by name/keyword, location and skill, with fresh consent checks and no access to private contact or résumé fields. See [Candidate discovery](contracts/CANDIDATE_DISCOVERY.md).
- Message candidates only through applications to owned jobs. Generic in-app alerts link to the conversation without including message text.
- Public company directory and profiles show published employers and active jobs. Candidates can follow companies and explicitly enable future first-publication in-app alerts; see [Company following](contracts/COMPANY_FOLLOWING.md).
- Create, update, publish, close, and review owned jobs.
- Open **Manage jobs → Edit job** to edit drafts, active or closed listings. Saves preserve publication status. Publication retries reuse the saved draft, and pending writes disable repeat submissions. The form exposes only fields supported by the API; industry is not collected.
- Review a paginated applicant pipeline with stage filters, submitted-profile snapshots, and private notes.
- Move applicants from Submitted to Reviewing or Rejected, then from Reviewing to Hired or Rejected, with concurrency protection and status history.
- View dashboard counts derived from owned jobs and applications.
- Propose and reschedule interviews, record completed/no-show outcomes, inspect schedule revisions and create subsequent rounds.
- Save private interview scorecard drafts with revision history and finalize a completed interview assessment. Final feedback is immutable and never exposed to candidates.
- Review hiring analytics by UTC application-submission cohort and optional owned job: recorded funnels, conversions, current statuses and average/median time-to-hire with missing-history counts.

### Admin

- Review dashboard statistics.
- Page through users, ban users with an audited reason, and lift bans.
- Page through applications and delete them with a persisted audit reason.
- Close jobs.
- Review the paginated **Job moderation** page at `/admin/jobs` and confirm closure. Existing applications remain; new applications stop.

### In-App Notifications

- Authenticated users have a private inbox, unread count and links to the relevant job, application or interview.
- Application/interview updates and saved-search job matches are persisted with the triggering workflow transaction.
- Read state persists; internal hiring notes and scorecards remain private. Email and push delivery are not part of this feature.

## Technology

### Backend

- Java 21
- Maven wrapper
- Spring Boot 4.0.6 and Spring Security 7
- Stateless JWT authentication with JJWT 0.12.6
- Spring Data JPA, Hibernate, PostgreSQL 17, and Flyway
- MapStruct 1.6.3, Lombok, validation, and SpringDoc OpenAPI
- Local filesystem profile-image storage exposed under `/uploads/**`

### Frontend

- Angular 21 standalone components
- Angular Router lazy feature routes
- NgRx SignalStore
- Tailwind CSS 4
- Strict TypeScript
- Vitest/JSDOM test tooling through Angular CLI
- Nginx production image with `/api` and `/uploads` reverse proxies

## Local Setup

Requirements:

- Java 21
- Node.js 22 or another version compatible with Angular 21
- npm 11, matching the checked-in lockfile package manager
- Docker Desktop with Docker Compose

Create the root environment file:

```powershell
Copy-Item .env.example .env
```

Update placeholder secrets in `.env`, then start PostgreSQL and pgAdmin. Compose reads this file automatically. When running Maven directly, export matching `DB_NAME`, `DB_USER`, `DB_PASS`, `DB_PORT` and `JWT_SECRET` values into that terminal if you changed the defaults; `application.yml` reads process environment variables, not the root `.env` file.

Use a valid email such as `admin@example.com` for `PGADMIN_EMAIL`; pgAdmin rejects reserved suffixes such as `.local`. This pgAdmin login is separate from the application's seeded `admin@jobsdb.local` account.

```powershell
docker compose up -d postgres pgadmin
```

Run the backend:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Run the frontend in a second terminal:

```powershell
cd frontend
npm.cmd ci
npm.cmd start
```

Local URLs:

| Service | URL |
| --- | --- |
| Frontend | `http://localhost:4200` |
| Backend API | `http://localhost:8080/api` |
| Swagger UI | `http://localhost:8080/swagger-ui.html` |
| OpenAPI JSON | `http://localhost:8080/api-docs` |
| pgAdmin | `http://localhost:5050` |

The Angular development server proxies `/api` and `/uploads` to `http://localhost:8080`.

Linux equivalents: `cp .env.example .env`, `cd backend && ./mvnw spring-boot:run`, and `cd frontend && npm ci && npm start`.

## Seed Data

Flyway creates:

- Admin account: `admin@jobsdb.local` / `password`
- A local seed employer used by sample jobs
- Twenty active sample jobs for public browsing

## API Overview

| Area | Endpoints |
| --- | --- |
| Authentication | `POST /api/auth/register/job-seeker`, `POST /api/auth/register/employer`, `POST /api/auth/login`, `POST /api/auth/refresh-token`, `POST /api/auth/logout` |
| Account security | `GET /api/account/security`, `POST /api/account/verification`, `POST /api/auth/verify-email`, `POST /api/auth/password/request`, `POST /api/auth/password/reset`, `POST /api/account/password` |
| Application withdrawal | `POST /api/applications/{id}/withdraw` |
| Public jobs | `GET /api/jobs`, `GET /api/jobs/{id}` |
| Public companies | `GET /api/companies`, `GET /api/companies/{id}`, `GET /api/companies/{id}/jobs` |
| Company following | `GET/PUT/DELETE /api/job-seeker/companies/{id}/follow`, `GET /api/job-seeker/following` |
| Candidate profile/settings | `GET/PUT /api/job-seeker/profile`, `POST /api/job-seeker/profile/image`, `GET/PUT /api/job-seeker/settings` |
| Applications | `POST /api/applications`, `GET /api/applications/my/page`, `GET /api/applications/{applicationId}` |
| Saved jobs | `GET /api/job-seeker/saved-jobs/page`, `PUT/DELETE /api/job-seeker/saved-jobs/{jobId}`, `GET /api/job-seeker/jobs/{jobId}/state` |
| Saved searches | `GET/POST /api/job-seeker/saved-searches`, `PATCH/DELETE /api/job-seeker/saved-searches/{searchId}`, `GET /api/job-seeker/saved-searches/{searchId}/jobs` |
| Private résumés | `GET/POST /api/job-seeker/resumes`, selection/deletion under `/api/job-seeker/resumes`, authenticated file and application attachment downloads |
| Employer profile/dashboard | `GET/PUT /api/employer/profile`, `GET /api/employer/stats`, `GET /api/employer/analytics` |
| Candidate discovery | `GET /api/employer/candidates?q=&location=&skill=&page=&size=`, `GET /api/employer/candidates/{id}`; employer-only safe fields |
| Job recommendations | `GET /api/job-seeker/recommendations?page=&size=`; own opt-in, current profile and explainable rule scores |
| Application messages | Candidate/employer `GET /api/{role}/messages`, `GET/POST /api/{role}/applications/{id}/messages`, `PUT /api/{role}/applications/{id}/messages/read`; role is `job-seeker` or `employer` |
| Employer jobs | `POST /api/jobs`, `PUT /api/jobs/{id}`, `PATCH /api/jobs/{id}/status`, `GET /api/employer/jobs` |
| Owned job editor | `GET /api/employer/jobs/{id}` includes drafts/closed jobs and requires employer ownership |
| Admin job moderation | `GET /api/admin/jobs/page`, `PATCH /api/admin/jobs/{id}/close` |
| Applicant review | `GET /api/employer/jobs/{jobId}/applicants/page`, `GET /api/employer/applications/{applicationId}`, `PATCH /api/employer/applications/{applicationId}/status` |
| Interviews | Candidate/employer list, detail, history and calendar routes under `/api/job-seeker/interviews` and `/api/employer/interviews`; proposals at `POST /api/employer/applications/{applicationId}/interviews` |
| Private scorecards | `GET/PUT /api/employer/interviews/{interviewId}/scorecard`, `POST .../scorecard/finalize`, `GET .../scorecard/history` |
| Notifications | `GET /api/notifications`, `GET /api/notifications/unread-count`, `PATCH /api/notifications/{id}/read` |
| Admin | `GET /api/admin/stats`, `GET /api/admin/users/page`, `POST/DELETE /api/admin/users/{id}/ban`, `GET /api/admin/applications/page`, `DELETE /api/admin/applications/{id}`, `PATCH /api/admin/jobs/{id}/close` |

This is a route overview, not a complete schema. Prefer paginated endpoints; legacy list routes remain for compatibility. JSON responses use `ApiResponse<T>`; PDF and calendar downloads return file content. See [the contract index](contracts/README.md) for payloads, ownership rules and lifecycle operations, or inspect the running API at `/api-docs`.

## Docker

See [the hiring API contract](contracts/HIRING_WORKFLOWS.md) for new endpoints, response examples, validation, auth rules, and compatibility notes. The [implementation summary](contracts/IMPLEMENTATION_SUMMARY.md) records the changes and verification evidence.

Start the complete production-like stack:

```powershell
docker compose up --build
```

Start the complete development stack with backend and frontend hot reload:

```powershell
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

Docker Compose persists PostgreSQL data, pgAdmin data, and uploaded profile images in named volumes. Do not run `docker compose down -v` unless you intend to delete that local data.

For isolated production-container smoke tests, use [Production container verification](contracts/DOCKER_VERIFICATION.md). It uses a separate Compose project, `jobsdb_test`, loopback ports, and dedicated volumes to verify Nginx routing, avatar uploads, Angular deep links and persistence after recreation.

The existing local stack was upgraded from Flyway V4 to V7, then V8 for notifications, V9 for saved searches, V10 for private résumé versions and V11 for interview scorecards. Each upgrade included backup/restore and preservation checks. See [the original upgrade](contracts/LOCAL_UPGRADE.md), [the notification release](contracts/NOTIFICATIONS.md#local-deployment), [the saved-search release](contracts/SAVED_SEARCHES.md#local-deployment), [the résumé release](contracts/RESUME_VERSIONS.md#local-deployment), and [the current scorecard release](contracts/SCORECARDS.md#local-deployment) for recovery evidence.

If port `5432` is already in use, change `DB_PORT` in `.env`, for example to `5433`.

## Nginx Routing

The production frontend image builds Angular and serves generated files through Nginx. Its configuration lives in `frontend/nginx.conf`.

| Request | Nginx behavior |
| --- | --- |
| `/api/**` | Proxies to the Spring Boot container at `http://backend:8080/api/**` |
| `/uploads/**` | Proxies uploaded profile images to `http://backend:8080/uploads/**` |
| Static assets such as `.js`, `.css`, and images | Serves files directly with a 30-day immutable cache header |
| Angular routes such as `/jobs/{id}` or `/employer/dashboard` | Falls back to `index.html` so Angular Router can handle the route |

Nginx enables gzip compression and accepts request bodies up to `7m`. This matches the backend multipart request limit while the profile-image storage adapter applies the stricter 5 MB image limit.

During local `npm.cmd start` development, Angular uses `frontend/proxy.conf.json` to forward `/api` and `/uploads` to `http://localhost:8080`.
The hot-reload Docker frontend uses `frontend/proxy.docker.conf.json`, which targets `http://backend:8080` on the Compose network.

## Verification

Backend tests and measured coverage:

```powershell
cd backend
.\mvnw.cmd verify
```

Frontend production build:

```powershell
cd frontend
npm.cmd run build
```

Frontend tests:

```powershell
cd frontend
npm.cmd run test:coverage
```

Database integration tests are opt-in locally. Use an isolated `jobsdb_test` database and the environment variables documented in [Hiring workflows](contracts/HIRING_WORKFLOWS.md#verification). The GitHub Actions workflow runs the backend suite and coverage gate against PostgreSQL 17, frontend tests/build, Playwright browser tests, three Compose configuration checks, and production-container smoke tests including pgAdmin and persistence after recreation. See [Testing and coverage](contracts/TESTING.md) for commands, viewport scope, database safeguards, and report locations.

Current boundaries: submitted external résumé/avatar URLs are preserved, but their linked bytes are not archived. Private uploaded PDF versions are retained separately for submitted applications. Legacy unpaged APIs remain available for compatibility. Access/refresh tokens retain the existing localStorage transport. See the contracts for migration and session details.

## Feature Contracts

See [Flow completion verification](contracts/FLOW_COMPLETION.md) for the 2026-11-29 registration, job editor, sign-in return and admin moderation changes.

The linked release and QA reports describe their dated runs. Their recorded results do not establish the state of a currently running stack or a new checkout.

### Interview Scheduling and Lifecycle

Employers can propose up to three interview slots from applicant review. Candidates accept a time or decline; both sides can cancel, and employers can reschedule with fresh candidate confirmation. Interview pages show upcoming/history views and confirmed meetings can be downloaded as calendar files. Confirmed overlaps are checked transactionally. See [Interview scheduling](contracts/INTERVIEW_SCHEDULING.md) for API contracts, timezone behavior, migration details and verification.

Employers can record completed/no-show outcomes after an interview ends and schedule subsequent rounds. Both participants can inspect prior schedules in the revision-history drawer. Frontend tests now produce measured coverage with CI thresholds. See [Interview lifecycle and coverage](contracts/INTERVIEW_LIFECYCLE_AND_COVERAGE.md) for rules, API additions and verification.

The authenticated notification bell opens a private inbox for job matches, application and interview updates. Filter unread items, mark them read and open the linked job, application or interview. Events are stored with the triggering workflow transaction; internal hiring notes stay private. See [In-app notifications](contracts/NOTIFICATIONS.md) for endpoints and verification. Email and push delivery are outside this feature.

Candidates can filter public jobs by keyword, location, salary range/currency, employment type and work mode, then sort by date or advertised minimum salary. Filters survive URL reloads and carry into saved searches with the same matching rules. First publication delivers one in-app alert per candidate/job even when several searches match. See [Advanced job search](contracts/ADVANCED_JOB_SEARCH.md) for V14 fields and [Saved searches and alerts](contracts/SAVED_SEARCHES.md) for matching and delivery rules.

Saved searches support versioned editing and explicit alert channels. New UI forms leave both channels off until selected; existing in-app choices remain intact. Verified email can receive immediate messages, daily digests at the next UTC midnight or weekly digests at the next Monday UTC midnight, through the configured SMTP queue. Unsent old sources are cancelled on changes/pause, and delivery rechecks current consent. See [Saved-search preferences](contracts/SAVED_SEARCH_PREFERENCES.md) for V15, stale-edit recovery and delivery boundaries.

Candidates can upload private PDF résumé versions and choose one for future applications. Each submission preserves that exact PDF; employers download it through ownership-checked API routes. Unused versions can be deleted, while submitted attachments are retained. Existing external résumé links remain supported. See [Private résumé versions](contracts/RESUME_VERSIONS.md) for limits, V10 schema, API contracts and verification.

Employers can record private interview scorecards with three ratings, evidence notes and a recommendation. Draft revisions are retained, stale saves cannot overwrite other changes, and completed interviews can receive an immutable final assessment. Feedback never changes application status or sends candidate notifications. See [Interview scorecards](contracts/SCORECARDS.md) for V11 schema, API contracts and verification.

Employer dashboards link to date-filtered hiring analytics: recorded application funnels, conversion rates, current statuses and average/median time-to-hire. Filters select a UTC submission cohort and optionally one owned job. Missing historical timestamps are disclosed and excluded from duration calculations. Current status counts include withdrawn applications. See [Hiring analytics](contracts/HIRING_ANALYTICS.md) for metric definitions, privacy boundaries and verification.

Account security provides registration email verification, resend/delivery status, forgotten-password recovery and authenticated password changes. Successful password changes invalidate all previous sessions. SMTP delivery is queued and disabled until configured; local development can capture emails with the optional Mailpit Compose profile. See [Account security](contracts/ACCOUNT_SECURITY.md) for setup, token rules and V12 schema.

Candidates can withdraw submitted or reviewing applications after confirmation. Submitted snapshots and résumé attachments remain available; active interviews are cancelled with revision history and the employer receives in-app alerts. Withdrawal is terminal and does not allow reapplication. See [Application withdrawal](contracts/APPLICATION_WITHDRAWAL.md) for V13 rules and [Feature roadmap](contracts/FEATURE_ROADMAP.md) for the completed ten-feature checklist and local verification. These source changes do not imply that an existing deployed database has been upgraded.
