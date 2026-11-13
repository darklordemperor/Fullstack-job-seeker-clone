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
|   |   |-- auth/            login and job-seeker/employer registration
|   |   |-- jobs/            public search, detail and shared apply/save controls
|   |   |-- job-seeker/      profile, applications, saved jobs/searches, résumés and settings
|   |   |-- employer/        dashboard, jobs, applicants, analytics, scorecards and settings
|   |   |-- interviews/      shared candidate/employer schedules and revision history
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
| Public | `/`, `/jobs`, `/jobs/:id` | URL-based keyword/location filters, pagination, detail, apply/save controls |
| Authentication | `/auth/login`, `/auth/register-job-seeker`, `/auth/register-employer` | Registration, login, token refresh and logout |
| Job seeker | `/job-seeker/profile`, `/job-seeker/my-applications`, `/job-seeker/settings` | Profile/work-history editing, avatar upload, submitted applications and preferences |
| Job seeker workspace | `/job-seeker/saved-jobs`, `/job-seeker/saved-searches`, `/job-seeker/resumes` | Saved jobs, current search matches and in-app alerts, private PDF versions |
| Employer | `/employer/dashboard`, `/employer/post-job`, `/employer/manage-jobs`, `/employer/applicants/:id`, `/employer/settings` | Company settings, job publishing and applicant pipeline with snapshots/private notes |
| Employer reporting | `/employer/analytics`, `/employer/interviews/:id/scorecard` | UTC cohort metrics and private draft/final interview feedback |
| Both hiring roles | `/job-seeker/interviews`, `/employer/interviews` | Proposals, acceptance, decline, cancellation, rescheduling, calendar downloads, outcomes and history according to role |
| Authenticated | `/notifications` | Private inbox, unread filtering, persistent read state and exact-record links |
| Admin | `/admin/dashboard`, `/admin/users`, `/admin/applications` | Statistics, user bans/unbans and audited application deletion |

Role groups use `roleGuard(...)`; the inbox uses `authenticatedGuard`. The backend enforces ownership and permissions. Candidate responses never include private employer notes or scorecards. API failures propagate to error/retry states; demo mode is disabled in both environment files. Profile-discovery and recommendation settings persist but do not trigger discovery or email delivery.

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
npm.cmd test -- --watch=false
npm.cmd run test:coverage
npm.cmd run build
```

Architecture checks run automatically before builds and unit tests. Angular runs Vitest with JSDOM; coverage reports are written under `coverage/`. The production build is served from `dist/JobSDB-clone/browser` by the Docker Nginx image. Nginx proxies `/api` and `/uploads` and falls back to `index.html` for Angular deep links.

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
