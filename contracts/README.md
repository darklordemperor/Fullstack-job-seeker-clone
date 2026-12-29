# Contracts and Project Documentation

Start with the [project guide](../README.md) for setup and features, or the [frontend guide](../frontend/README.md) for Angular source ownership, routes and scripts. SpringDoc generates the running API schema at `/api-docs`, with Swagger UI at `/swagger-ui.html`. Run `npm run generate:contracts` (and `npm run check:contracts` in CI) inside `frontend/` to sync [api-endpoints.json](api-endpoints.json) and `frontend/src/app/data/dto/generated-api.contracts.ts` against the Spring REST controllers.

## Feature Contracts

| Document | Scope |
| --- | --- |
| [Hiring workflows](HIRING_WORKFLOWS.md) | Authentication/refresh, application snapshots, applicant transitions, permissions, pagination and V5 schema |
| [Account security](ACCOUNT_SECURITY.md) | Verification, recovery/change, credential revocation, queued SMTP delivery and V12 schema |
| [Application withdrawal](APPLICATION_WITHDRAWAL.md) | Candidate confirmation, terminal withdrawal, retained history, interview cancellation and V13 schema |
| [Advanced job search](ADVANCED_JOB_SEARCH.md) | Stored employment/work mode, currency-scoped salary search/sort, shared saved-search/alert matching and V14 schema |
| [Saved-search preferences](SAVED_SEARCH_PREFERENCES.md) | Versioned editing, explicit channels, UTC email frequency, consent-aware digest queue and V15 schema |
| [Company following](COMPANY_FOLLOWING.md) | Public company directory/profiles/jobs, private follows, explicit future alerts and V16 schema |
| [Candidate discovery](CANDIDATE_DISCOVERY.md) | Employer-only opt-in search/details, safe profile projection, immediate read exclusion on revocation and V17 index |
| [Job recommendations](JOB_RECOMMENDATIONS.md) | Private opt-in matching, literal skill/location and same-currency salary evidence, bounded rule scores and current job exclusions |
| [Application messaging](APPLICATION_MESSAGING.md) | Participant-scoped conversations, ordered plain-text history, monotonic unread watermarks, retry-safe sends and V18 schema |
| [Thai localization](THAI_LOCALIZATION.md) | EN/TH screens, forms, statuses, validation, date/number presentation, preference/error fallbacks and user-content boundaries |
| [Candidate workspace](CANDIDATE_WORKSPACE_RELEASE.md) | Saved-jobs page, work-experience editor and additive API contract |
| [Interview scheduling](INTERVIEW_SCHEDULING.md) | Proposals, acceptance/decline, rescheduling, cancellation, timezones, calendar export and V6 schema |
| [Interview lifecycle](INTERVIEW_LIFECYCLE_AND_COVERAGE.md) | Completed/no-show outcomes, numbered rounds, retained schedule revisions and V7 schema |
| [In-app notifications](NOTIFICATIONS.md) | Private inbox, unread/read state, transactional events, record links and V8 schema |
| [Saved searches and job alerts](SAVED_SEARCHES.md) | Private criteria, matching jobs, first-publication alerts, pause/resume and V9 schema |
| [Private résumé versions](RESUME_VERSIONS.md) | PDF uploads, authenticated downloads, immutable application attachments, retention and V10 schema |
| [Interview scorecards](SCORECARDS.md) | Employer-only feedback, draft revisions, immutable finalization, concurrency and V11 schema |
| [Hiring analytics](HIRING_ANALYTICS.md) | UTC submission cohorts, recorded funnels, conversions, statuses, time-to-hire and incomplete history; no new migration |

## Architecture and Verification Guides

- [Feature roadmap](FEATURE_ROADMAP.md): the completed ten-feature goal, acceptance criteria and current local verification checkpoint.

- [Clean Architecture](CLEAN_ARCHITECTURE.md): backend/frontend layers, ports/adapters, request flows and automated source-boundary checks.
- [Testing and coverage](TESTING.md): commands, isolated `jobsdb_test` safeguards, coverage gates, browser matrix and CI artifacts.
- [Production container verification](DOCKER_VERIFICATION.md): isolated PostgreSQL 17, Nginx/API/uploads, production browser checks and persistence after recreation.
- [Local V4 to V7 upgrade](LOCAL_UPGRADE.md): historical backup/restore rehearsal and preservation checks; subsequent upgrade evidence is in the relevant feature documents.

## Dated Implementation and Release Evidence

- [Feature implementation, 2026-12-01](FEATURE_IMPLEMENTATION.md): the original account/withdrawal checkpoint, its file manifest and scoped verification. Later feature documents and the [roadmap](FEATURE_ROADMAP.md) record subsequent work.

- [Flow completion, 2026-11-29](FLOW_COMPLETION.md): registration names, recoverable job publication/editing, safe post-login return and administrative job closure, with changed-file manifest and local verification.

These reports retain their original verification scope and outcomes. They do not establish the state of a currently running stack or a new checkout. Feature documents also contain dated verification/deployment sections; use their contract sections for behavior and current source/configuration for implementation.

- [Implementation summary](IMPLEMENTATION_SUMMARY.md): initial hiring implementation, file ownership, local checks and recorded limitations.
- [QA coverage audit](QA_COVERAGE_AUDIT.md): recorded gaps and proposed verification work.
- [QA verification results](QA_VERIFICATION_RESULTS.md): measured coverage, test counts, responsive fixes and environment limitations from that run.
- [P4 release verification](P4_RELEASE_VERIFICATION.md): accessibility fixes, Linux/browser results, CI publication status and dependency findings at that milestone.
- [Security release verification](SECURITY_RELEASE_VERIFICATION.md): dependency patches, npm audits and recorded local/hosted deployment checks.
