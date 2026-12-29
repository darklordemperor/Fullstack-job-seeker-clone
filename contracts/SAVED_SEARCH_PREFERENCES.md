# Saved-search editing and channel preferences

Flyway V15 extends V9/V14 saved searches with versioned editing, explicit channel choices and durable email matches. Existing saved searches retain their previously enabled in-app channel and remain opted out of email. New UI forms start with both channels unchecked; saving a search without channels remains useful for current matching results.

## HTTP contract

All routes require the candidate owner and use `ApiResponse<T>`. Read models add `inAppEnabled`, `emailEnabled`, `emailFrequency` and positive integer `version`; no email addresses, match bookkeeping, outbox IDs or recipient IDs are exposed.

`POST /api/job-seeker/saved-searches` accepts the existing criteria plus:

```json
{ "name": "Remote Java", "query": "Java", "workMode": "REMOTE",
  "inAppEnabled": true, "emailEnabled": false, "emailFrequency": "DAILY" }
```

An omitted legacy channel choice preserves the original enable-alert API intent: in-app true, email false. The current UI sends both booleans explicitly. Email opt-in requires the account's **verified sign-in email**, not the independently editable contact email. Unverified email opt-in returns 400 and makes no search change. Frequencies are `IMMEDIATE`, `DAILY` and `WEEKLY`; an omitted frequency defaults to IMMEDIATE. In-app notifications remain immediate; frequency applies only to email.

`PUT /api/job-seeker/saved-searches/{searchId}` replaces owned criteria and channel preferences while preserving the master paused/enabled state:

```json
{
  "search": {
    "name": "Remote Java", "query": "Java", "location": "Bangkok",
    "salaryMin": 50000, "salaryMax": 90000, "currency": "THB",
    "employmentType": "FULL_TIME", "workMode": "REMOTE", "sort": "NEWEST",
    "inAppEnabled": false, "emailEnabled": true, "emailFrequency": "WEEKLY"
  },
  "expectedVersion": 1
}
```

Missing/nonpositive version is 400, missing/other-owner search 404, stale version or duplicate criteria 409. Successful edits increment version and invalidate that search's unsent prior email sources in the same transaction. Duplicate identity still uses only normalized matching criteria, ignoring name, result sort and channel/frequency settings. Editing does not create another search or consume another capacity slot; the 20-search owner limit remains unchanged.

The existing `PATCH {enabled:boolean}` pauses/resumes all selected channels. Actual state changes increment version and cancel unsent old sources; an idempotent repeat leaves version and pending sources unchanged. Delete cascades the search's email sources while retaining existing notifications. A concurrent edit uses the same user-row lock as creation/queueing and compares the saved version, so only one writer can win the same expected version.

## Publication, timing and deduplication

Only the existing durable **first-publication** claim captures alerts. In-app insertion and email-match insertion join that job-status transaction and reuse `JobSearchSql.MATCH`. In-app delivery additionally requires `inAppEnabled`. Email capture requires `emailEnabled`, verified email, enabled search and an unbanned candidate. Editing, saving, re-enabling, active-job edits or republication do not discover or backfill historical email matches.

Each email match records its source search/version and job. Daily mail is due at the **next UTC midnight**; weekly mail at the **next Monday UTC midnight**. Immediate sources are due at capture. Publication sources expire after 30 days. The scheduler uses the existing opt-in SMTP configuration from [Account security](ACCOUNT_SECURITY.md); no extra external service or credentials are introduced.

The queue matures at most 20 recipients per preparation, locking recipients with `FOR UPDATE SKIP LOCKED`. It groups up to 50 currently due jobs into one mail, with a unique `(recipient,job)` claim across overlapping searches and frequencies. The earliest eligible due source claims a job once; later overlapping sources do not queue another email. Larger due sets are processed in subsequent batches. Queued mail expires after seven days, with source expiry also rechecked.

Before each SMTP lease/retry, the body is rebuilt from still-eligible claimed jobs. Search versions, channel/paused state, verification, bans, current matching criteria, active jobs and expiry are rechecked. An invalid item is omitted from a mixed digest; a wholly invalid digest becomes FAILED with a scrubbed body and is not sent. A cancelled queued claim is not backfilled through another search later. This explicit policy preserves duplicate safety when preferences change between capture and delivery. The sender does not recall an email already leased/in flight; changes after that delivery boundary may arrive too late to prevent that send.

The existing SMTP worker sends outside the database transaction, uses lease acknowledgements, retries/backoff and body scrubbing. SMTP remains **at least once** if a process crashes after server acceptance but before acknowledgement. Database publication/match/email claims are duplicate-safe; that does not promise exactly-once external inbox delivery. SENT means SMTP accepted the message. Tests use only local Mailpit; external provider delivery/deployment was not performed.

## UI and recovery

The same form creates and edits saved searches. Edit copies every criterion/channel/frequency and the observed version; cancellation makes no write. Pending writes disable the form and prevent duplicate submissions. Failed edits preserve the draft and show recovery guidance. A stale edit can be cancelled, the list refreshed, and the current record reopened. Successful editing clears stale matching results until the user requests current matches again. Paused searches explicitly explain that editing does not resume them.

Email controls link to Account security for verification and explain UTC timing. New controls and editing actions have EN/TH labels; completion of the older page's full translation remains roadmap task 10. Existing save-alert browser tests now explicitly opt into in-app alerts rather than relying on a preselected channel.

## Database ownership

- `saved_searches`: additive booleans, checked email frequency, positive version and composite owner key.
- `saved_search_email_matches`: owner-consistent source/job key, captured version, due/expiry timestamps and PENDING/QUEUED/CANCELLED lifecycle; search deletion cascades sources.
- `job_alert_email_claims`: unique recipient/job claim pointing to the shared outbox, indexed by outbox for bounded rendering.
- `SavedSearchUseCase`: normalized criteria, version input and verified-email policy. Ports/models remain framework-free.
- `JdbcSavedSearchAdapter`: owner/version writes and transactional first-publication capture. `JdbcJobAlertEmailAdapter`: durable maturity, deduplication and consent-aware rendering. `JdbcMailOutboxAdapter` prepares/revalidates job mail before leasing; account token purposes remain separate and unchanged.

## Verification checkpoint

- Backend full Maven verify: **197 passed**, zero failures/errors/skips, including **60 isolated PostgreSQL integration tests**; business coverage gates passed.
- `SavedSearchPreferencesIntegrationTest`: seven cases cover owner/version/paused rules, verification, concurrent edits/queueing, overlap/republication deduplication, UTC boundaries, mixed digest re-rendering on opt-out/retry, pause/resume without backfill and banned/closed exclusions. Daily/weekly maturity is exercised by advancing isolated fixture due timestamps, not by claiming a real day/week elapsed.
- Frontend: **244 tests passed across 58 files**, architecture checks, production build and V8 coverage gates passed (statements 76.82%, branches 78.18%, functions 61.20%, lines 79.12%).
- New browser acceptance: **8 passed** in Chromium/WebKit at 390px and 1440px, including actual SMTP verification/job mail, explicit opt-in/off, persisted daily frequency, future-only delivery, unverified failure and recovery from a real stale edit.
- Existing browser regression: **34 passed** in Chromium/WebKit across account SMTP/security, advanced search, saved search (four viewport sizes) and general hiring. New tests wait for the existing checkbox state to render before changing an edit, so asynchronous form updates are exercised correctly.
- No commit/push/deployment or application-database writes were performed. Logs remain under ignored `backend/target/saved-preferences-*.log` and `frontend/tmp/flow-completion/saved-preferences-*.log`.

## Checkpoint file manifest

Edited **37 files** (+8 added, 29 modified, 0 removed) for task 5. Earlier flow/account/search changes remain intact; this is not a manifest of the entire dirty worktree.

| File | Action | Purpose |
|---|---|---|
| [AGENTS.md](../AGENTS.md) | Modified | Align current routes, feature scope, schema, contributor invariants or roadmap evidence. |
| [README.md](../README.md) | Modified | Align current routes, feature scope, schema, contributor invariants or roadmap evidence. |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/model/SavedSearchCommand.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/model/SavedSearchCommand.java) | Modified | Carry typed channel/frequency/version data and the owner-scoped update operation. |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/port/SavedSearchPort.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/port/SavedSearchPort.java) | Modified | Carry typed channel/frequency/version data and the owner-scoped update operation. |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/jobseeker/SavedSearchUseCase.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/jobseeker/SavedSearchUseCase.java) | Modified | Validate expected version, normalize criteria and require verified account email for opt-in. |
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/model/SavedSearch.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/model/SavedSearch.java) | Modified | Carry typed channel/frequency/version data and the owner-scoped update operation. |
| [backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcSavedSearchAdapter.java](../backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcSavedSearchAdapter.java) | Modified | Apply owner/version changes and cancellation; capture only opted-in first-publication in-app/email sources. |
| [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/dto/request/SavedSearchRequest.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/dto/request/SavedSearchRequest.java) | Modified | Add validated owner-only editing, typed channel/frequency input and OpenAPI descriptions. |
| [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/SavedSearchController.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/SavedSearchController.java) | Modified | Add validated owner-only editing, typed channel/frequency input and OpenAPI descriptions. |
| [backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/jobseeker/SavedSearchUseCaseTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/jobseeker/SavedSearchUseCaseTest.java) | Modified | Verify versioned edits, channel defaults, transport, consent, concurrency, timing or retained regression behavior. |
| [backend/src/test/java/com/darklordempeor/jobsdb/integration/HiringIntegrationTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/integration/HiringIntegrationTest.java) | Modified | Verify versioned edits, channel defaults, transport, consent, concurrency, timing or retained regression behavior. |
| [contracts/README.md](../contracts/README.md) | Modified | Align current routes, feature scope, schema, contributor invariants or roadmap evidence. |
| [contracts/SAVED_SEARCHES.md](../contracts/SAVED_SEARCHES.md) | Modified | Align current routes, feature scope, schema, contributor invariants or roadmap evidence. |
| [frontend/README.md](../frontend/README.md) | Modified | Align current routes, feature scope, schema, contributor invariants or roadmap evidence. |
| [frontend/e2e/saved-search-workflows.spec.ts](../frontend/e2e/saved-search-workflows.spec.ts) | Modified | Verify versioned edits, channel defaults, transport, consent, concurrency, timing or retained regression behavior. |
| [frontend/src/app/data/mappers/saved-search.mapper.ts](../frontend/src/app/data/mappers/saved-search.mapper.ts) | Modified | Map explicit channel choices and send versioned edits through the typed repository boundary. |
| [frontend/src/app/data/saved-search.repository.spec.ts](../frontend/src/app/data/saved-search.repository.spec.ts) | Modified | Verify versioned edits, channel defaults, transport, consent, concurrency, timing or retained regression behavior. |
| [frontend/src/app/data/saved-search.repository.ts](../frontend/src/app/data/saved-search.repository.ts) | Modified | Map explicit channel choices and send versioned edits through the typed repository boundary. |
| [frontend/src/app/domain/repositories/saved-search.repository.port.ts](../frontend/src/app/domain/repositories/saved-search.repository.port.ts) | Modified | Map explicit channel choices and send versioned edits through the typed repository boundary. |
| [frontend/src/app/domain/saved-search.model.ts](../frontend/src/app/domain/saved-search.model.ts) | Modified | Extend the existing saved-search model for channel choices and observed version. |
| [frontend/src/app/features/job-seeker/saved-searches/saved-searches.component.spec.ts](../frontend/src/app/features/job-seeker/saved-searches/saved-searches.component.spec.ts) | Modified | Verify versioned edits, channel defaults, transport, consent, concurrency, timing or retained regression behavior. |
| [frontend/src/app/features/job-seeker/saved-searches/saved-searches.component.ts](../frontend/src/app/features/job-seeker/saved-searches/saved-searches.component.ts) | Modified | Provide edit/cancel and explicit channel/frequency controls, paused-state guidance and verification access. |
| [frontend/src/app/features/job-seeker/saved-searches/saved-searches.store.spec.ts](../frontend/src/app/features/job-seeker/saved-searches/saved-searches.store.spec.ts) | Modified | Verify versioned edits, channel defaults, transport, consent, concurrency, timing or retained regression behavior. |
| [frontend/src/app/features/job-seeker/saved-searches/saved-searches.store.ts](../frontend/src/app/features/job-seeker/saved-searches/saved-searches.store.ts) | Modified | Own editing context, guard pending writes, preserve failed drafts and clear stale matching results. |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/model/AccountModels.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/model/AccountModels.java) | Modified | Carry internal mail purpose without changing account-action token purposes. |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/port/JobAlertEmailPort.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/port/JobAlertEmailPort.java) | Added | Expose durable maturity and consent-aware rendering through a framework-free port. |
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/model/EmailFrequency.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/model/EmailFrequency.java) | Added | Define the supported email timing options without framework dependencies. |
| [backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcJobAlertEmailAdapter.java](../backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcJobAlertEmailAdapter.java) | Added | Queue bounded due digests with recipient locks and unique claims; render only currently eligible sources. |
| [backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcMailOutboxAdapter.java](../backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcMailOutboxAdapter.java) | Modified | Prepare job mail and rebuild or suppress its body at each SMTP lease/retry. |
| [backend/src/main/resources/db/migration/V15__saved_search_preferences_and_email.sql](../backend/src/main/resources/db/migration/V15__saved_search_preferences_and_email.sql) | Added | Add channel/version fields and owner-consistent durable email sources and recipient/job claims without historical opt-in. |
| [backend/src/test/java/com/darklordempeor/jobsdb/integration/SavedSearchPreferencesIntegrationTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/integration/SavedSearchPreferencesIntegrationTest.java) | Added | Verify versioned edits, channel defaults, transport, consent, concurrency, timing or retained regression behavior. |
| [contracts/ADVANCED_JOB_SEARCH.md](../contracts/ADVANCED_JOB_SEARCH.md) | Modified | Align current routes, feature scope, schema, contributor invariants or roadmap evidence. |
| [contracts/FEATURE_ROADMAP.md](../contracts/FEATURE_ROADMAP.md) | Modified | Align current routes, feature scope, schema, contributor invariants or roadmap evidence. |
| [contracts/SAVED_SEARCH_PREFERENCES.md](../contracts/SAVED_SEARCH_PREFERENCES.md) | Added | Document version/channel contracts, scheduling, cancellation, evidence and this exact checkpoint manifest. |
| [frontend/e2e/advanced-search-workflows.spec.ts](../frontend/e2e/advanced-search-workflows.spec.ts) | Modified | Verify versioned edits, channel defaults, transport, consent, concurrency, timing or retained regression behavior. |
| [frontend/e2e/mailpit.helper.ts](../frontend/e2e/mailpit.helper.ts) | Added | Poll only the isolated loopback Mailpit sink for browser acceptance. |
| [frontend/e2e/saved-preferences-workflows.spec.ts](../frontend/e2e/saved-preferences-workflows.spec.ts) | Added | Verify versioned edits, channel defaults, transport, consent, concurrency, timing or retained regression behavior. |

