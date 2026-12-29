# JobsDB Frontend

Angular 21 web app using standalone components, lazy routes, NgRx SignalStore, strict TypeScript, Tailwind CSS 4 and functional HTTP interceptors. See the [root guide](../README.md) for backend, database and Docker setup.

## Source Structure

```text
frontend/
|-- src/app/
|   |-- core/                auth/session, guards, DI, interceptors, i18n, notifications and shell
|   |-- application/use-cases/ framework-independent workflow rules
|   |-- domain/              models, rules, pagination and repository contracts
|   |-- data/                HTTP repositories, wire DTOs and request mappers
|   |-- features/
|   |   |-- home/            public landing/search entry
|   |   |-- auth/            login, registration, verification and password security/recovery
|   |   |-- jobs/            public search, detail and shared apply/save controls
|   |   |-- companies/       public directory/profile/jobs and private candidate following
|   |   |-- job-seeker/      profile, applications, saved jobs/searches, recommendations, résumés and settings
|   |   |-- employer/        dashboard, candidate discovery, jobs, applicants, analytics, scorecards and settings
|   |   |-- interviews/      shared candidate/employer schedules and revision history
|   |   |-- messages/        shared private application conversations, explicit read state and retry workflow
|   |   |-- notifications/   private inbox and record links
|   |   `-- admin/           dashboard, users/bans and application moderation
|   |-- shared/              reusable UI and pipes
|   |-- app.config.ts        providers and HTTP interceptors
|   `-- app.routes.ts        top-level routes and guards
|-- src/environments/        development/production API settings
|-- public/                  static assets
|-- e2e/                     Playwright workflows and responsive checks
|-- scripts/                 architecture check, E2E backend launcher and container verification
|-- angular.json             Angular build, serve and test configuration
|-- vitest.config.ts         unit-test coverage configuration
|-- playwright.config.ts     browser projects and isolated test servers
|-- proxy.conf.json          local backend proxy
|-- proxy.docker.conf.json   development Compose backend proxy
|-- proxy.e2e.conf.json      isolated E2E backend proxy
`-- nginx.conf              production API/uploads proxy and SPA fallback
```

Features inject contracts through `core/di/repository.tokens.ts`; implementations are bound in `repository.providers.ts`. HTTP calls belong in `data/`. Domain and application code stay free of Angular/NgRx; RxJS observable contracts are allowed. Multi-step workflows use SignalStore. See [Clean Architecture](../contracts/CLEAN_ARCHITECTURE.md) and [agent rules](../AGENTS.md) before adding features.

## Routes and Features

| Access | Routes | Features |
| --- | --- | --- |
| Public | `/`, `/jobs`, `/jobs/:id` | URL-based keyword/location, salary/currency and employment/work-mode filters, date/salary sorting, pagination, detail and apply/save controls |
| Authentication | `/auth/login`, `/auth/register-job-seeker`, `/auth/register-employer` | Registration, login, token refresh and logout |
| Account security | `/account/security`, `/auth/verify-email`, `/auth/forgot-password`, `/auth/reset-password` | Verification status/resend, deliberate link consumption, recovery and password changes |
| Job seeker | `/job-seeker/profile`, `/job-seeker/my-applications`, `/job-seeker/settings` | Profile/work-history editing, avatar upload, application history/withdrawal and preferences |
| Job seeker workspace | `/job-seeker/saved-jobs`, `/job-seeker/saved-searches`, `/job-seeker/resumes` | Saved jobs, editable searches, explicit in-app/email channels and frequency, current matches and private PDF versions |
| Public companies | `/companies`, `/companies/:id` | Public directory, safe company details and active jobs |
| Candidate following | `/job-seeker/following` | Own followed companies, explicit future in-app alerts and unavailable-company removal |
| Job recommendations | `/job-seeker/recommendations` | Private opt-in recommendations, current profile matching, explicit reasons/scores and shared apply/save actions |
| Employer | `/employer/dashboard`, `/employer/post-job`, `/employer/manage-jobs`, `/employer/applicants/:id`, `/employer/settings` | Company settings, job publishing and applicant pipeline with snapshots/private notes |
| Employer reporting | `/employer/analytics`, `/employer/interviews/:id/scorecard` | UTC cohort metrics and private draft/final interview feedback |
| Candidate discovery | `/employer/candidates` | Employer-only paginated search of opted-in safe profiles; URL filters, current-consent detail checks and no private contact/résumé fields |
| Employer job editor | `/employer/jobs/:id/edit` | Load an owned draft/active/closed job, edit fields and save without changing its status; retry publication using the same saved job |
| Both hiring roles | `/job-seeker/interviews`, `/employer/interviews` | Proposals, acceptance, decline, cancellation, rescheduling, calendar downloads, outcomes and history according to role |
| Application messaging | `/job-seeker/messages?applicationId=...`, `/employer/messages?applicationId=...` | Participant-only inbox/history, explicit unread watermarks, same-ID send retries and read-only terminal history |
| Authenticated | `/notifications` | Private inbox, unread filtering, persistent read state and exact-record links |
| Admin | `/admin/dashboard`, `/admin/users`, `/admin/applications` | Statistics, user bans/unbans and audited application deletion |
| Admin jobs | `/admin/jobs` | Paginated listings, confirmation before closing and retryable failure states |

Role groups use `roleGuard(...)`; the inbox uses `authenticatedGuard`. The backend enforces ownership and permissions. Candidate responses never include private employer notes or scorecards. API failures propagate to error/retry states; demo mode is disabled in both environment files. Candidate discovery uses the saved explicit opt-in and current ban status on every request, exposes only name/location/summary/skill names, and refreshes when the window regains focus. Recommendations use an independent saved opt-in and current skills/location/salary, show literal-match reasons and rule scores, and exclude closed/already-applied/banned-employer jobs. Neither feature sends email.

Protected routes and public job actions preserve `returnUrl` through sign-in/registration. Destinations are limited to internal public/authenticated pages and the signed-in role's route group. Returning to a job never submits an application automatically. The job editor uses component-scoped `JobEditorStore`; pending writes are guarded, failed publication retains the committed draft ID, and the URL becomes its edit URL so reloading resumes that draft. Industry is omitted because the API does not support it.

Messaging renders bodies as plain text. An unconfirmed send retains its original ID/text across reloads in user/application-scoped sessionStorage, with in-memory fallback if storage is blocked. Drafts clear on sign-out/account switch; they are not permanent localStorage history. Opening a thread does not mark messages or notification items read. See [Application messaging](../contracts/APPLICATION_MESSAGING.md) for pagination and delivery boundaries.

## Development

Use Node.js 22 (the Docker/CI version) and the declared npm package manager, `npm@11.11.0`. Start PostgreSQL and the API using the root guide, then run from this folder:

```powershell
npm.cmd ci
npm.cmd start
```

Open `http://localhost:4200`. The default proxy sends `/api` and `/uploads` to `http://localhost:8080`. Both environments use the relative API base `/api`. Development Compose uses `proxy.docker.conf.json` and reaches `backend:8080` instead.

## Build and Unit Tests

```powershell
npm.cmd run check:architecture
npm.cmd run check:i18n
npm.cmd test -- --watch=false
npm.cmd run test:coverage
npm.cmd run build
```

Architecture and localization checks run automatically before builds, unit tests and coverage. Angular runs Vitest with JSDOM; coverage reports are written under `coverage/`. The production build is served from `dist/JobSDB-clone/browser` by the Docker Nginx image. Nginx proxies `/api` and `/uploads` and falls back to `index.html` for Angular deep links.

EN/TH presentation lives in `core/i18n/`: explicit text catalogs, preference storage, locale-aware date/number pipes, system-error fallbacks and notification formatting. Preserve user text and API/select values when adding a translation. See [Thai localization](../contracts/THAI_LOCALIZATION.md) for the complete rules and browser workflows.

See [Testing and coverage](../contracts/TESTING.md) for coverage gates and report locations.

## Browser Tests

Playwright starts its own API on `127.0.0.1:8085` and Angular server on `127.0.0.1:4207`. Keep those ports free and use Java 21 plus an isolated PostgreSQL database named **jobsdb_test**. Tests write fixtures; do not use the application database or run database integration tests concurrently.

Set `TEST_DATABASE_URL`, `TEST_DATABASE_USER` and `TEST_DATABASE_PASSWORD` for that database. The launcher's default URL is `jdbc:postgresql://127.0.0.1:55437/jobsdb_test`; it rejects other database names.

```powershell
npx.cmd playwright install chromium firefox webkit
npm.cmd run test:e2e:chromium
# All configured browser projects:
npm.cmd run test:e2e
```

`npm.cmd run check:e2e` type-checks browser tests and runs automatically before either E2E script. Chromium runs the full configured suite; Firefox and WebKit run the workflow/notification files selected in `playwright.config.ts`. Reports appear in `playwright-report/` and `test-results/`.

The [contract index](../contracts/README.md) links feature behavior, database safeguards and dated verification results. Commands here describe the checked-in configuration; historical reports are separate evidence of their recorded runs.
