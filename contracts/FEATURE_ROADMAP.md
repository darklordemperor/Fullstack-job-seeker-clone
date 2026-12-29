# Feature goal: tasks 1–10

Owner-approved scope: implement all ten features listed on 2026-12-01. Keep this goal active until every acceptance flow is implemented and verified. Existing local changes from FLOW_COMPLETION.md must be preserved. Commit/push/deployment are separate authorizations.

| # | Feature | Required end state | State |
|---|---|---|---|
| 1 | Real email and verification | Transactional queued SMTP delivery with retries/status; registration verification link; expiry, single use and resend | Implemented; locally verified |
| 2 | Password recovery/change | Generic recovery request, single-use expiring reset link, authenticated password change, session revocation | Implemented; locally verified |
| 3 | Application withdrawal | Candidate confirmation, allowed-state rules, retained snapshots/timeline, employer visibility, pending-interview handling | Implemented; locally verified |
| 4 | Advanced job search | Persist employment type/work mode; salary/currency/type/mode filters and sorting shared by API, URL and saved searches | Implemented; locally verified |
| 5 | Saved-search editing and alert preferences | Edit existing criteria, opt-in channels/frequency, duplicate prevention and explicit no-backfill semantics | Implemented; locally verified |
| 6 | Public company pages/following | Public-only company details/jobs, follow/unfollow, opted-in first-publication alerts | Implemented; locally verified |
| 7 | Opt-in candidate discovery | Employer candidate search; disable removes discovery; restricted profile fields; no private résumé/contact exposure | Implemented; locally verified |
| 8 | Explainable recommendations | Skill/location/salary rules, visible reasons, preferences respected, closed jobs excluded | Implemented; locally verified |
| 9 | Application messaging | Participant-scoped threads, paged messages, unread state/notifications and duplicate-safe sends | Implemented; locally verified |
| 10 | Complete Thai flows | All product screens/forms/statuses/validation/error feedback/date-number presentation in selected language, with fallback checks | Implemented; locally verified |

## Delivery and verification rules

- PostgreSQL 17 remains the explicit project target; additive Flyway migrations and framework-free application ports/models preserve existing boundaries.
- Each feature needs backend rules/persistence/API, repository/token wiring, actual UI flows, appropriate negative/ownership/concurrency tests and browser verification.
- Local SMTP delivery is tested against an isolated Mailpit instance. External provider delivery requires deployment-specific environment configuration; never commit SMTP credentials or send to real people as a test.
- Auth action tokens are random, purpose-bound, hashed at rest and consumed once. Email links never carry access/refresh tokens. Outbox bodies are private and scrubbed after delivery/expiry.
- Existing account/application data is not fabricated or destructively reset. Tests use only jobsdb_test.
- Verification evidence and exact outstanding work are recorded here; a green narrow test is not completion of all ten features.

## Current checkpoint

2026-12-01: **all tasks 1–10 are implemented and locally verified**. The final product source passed 306 frontend tests, architecture/localization checks, production build and the complete 232-case Chromium/WebKit regression, with no failures, skips or flaky cases. Retained verification of the unchanged backend is 239 tests, including 81 PostgreSQL integration tests. Earlier six-flow changes are preserved. Existing deployed databases and external SMTP providers were not changed. See [Thai localization](THAI_LOCALIZATION.md) for the final 78-file task-10 manifest and exact verification boundaries.

### Current flow audit

This table maps current source and contracts. The verification checkpoint distinguishes fresh browser/unit checks from the retained backend evidence.

| Area | Current implementation | Verification and intended scope |
|---|---|---|
| Accounts | Registration/login, refresh/logout, role guards; verification, recovery and password-change API/UI with queued SMTP | Tasks 1–2 verified locally; deployment-specific external SMTP configuration remains an operational step |
| Applications | Apply, submitted-profile/résumé snapshots, private timelines, employer status transitions; confirmed candidate withdrawal with active-interview cancellation and employer alerts | Task 3 verified locally; history and ownership rules retained |
| Job search | URL-based keyword/location/salary/currency/arrangement filters and date/salary sorting; persisted job arrangements and shared saved/alert matching | Task 4 locally verified; see ADVANCED_JOB_SEARCH.md |
| Saved searches | Versioned editing, explicit in-app/email choices, immediate/daily/weekly email, paused-state preservation, shared criteria and consent-aware first-publication delivery | Task 5 locally verified; SMTP still requires deployment configuration |
| Companies | Public directory/profile/active jobs, private candidate follows and explicitly opted-in future first-publication alerts | Task 6 locally verified; no implicit email or historical backfill |
| Discovery | Employer-only literal search and safe detail reads using current consent/ban/role, explicit settings consent and fresh UI checks | Task 7 locally verified; revocation excludes subsequent server reads, with no implicit invitation/email or private résumé/contact exposure |
| Recommendations | Private independent opt-in, current profile skill/location/salary evidence, visible rule scores and eligible active-job paging with apply/save | Task 8 locally verified; no inferred hiring probability, random cold-start results or email |
| Messaging | Participant-scoped application inbox/conversation, plain-text pages, monotonic unread watermarks, generic alerts, concurrent-safe sends and session-scoped retries | Task9 locally verified, including lost-response/reload retry, terminal history and blocked-storage feedback; no external delivery or streaming |
| Thai | EN/TH public, candidate, employer and admin screens; reactive forms/statuses/feedback, locale dates/numbers, document language and blocked-storage/error fallbacks | Task 10 locally verified: 20 Thai phone/desktop cases within the complete 232-case regression; 57-component localization gate, unit tests and production build pass. See THAI_LOCALIZATION.md |
| Other existing hiring features | Résumé versions, interview lifecycle/calendar/history, employer-only scorecards/revisions, hiring analytics and admin moderation | Preserve these flows while extending the application lifecycle and privacy boundaries |

### Verification checkpoint

- Latest full backend run: **239 tests passed, zero failures/errors/skips**, including **81 database integration tests** against isolated PostgreSQL 17 / `jobsdb_test`. Maven `verify` and JaCoCo business gates passed. The earlier 85% token coverage failure was resolved with crypto-provider failure testing, without lowering any threshold.
- Frontend final checkpoint: **306 tests passed across 70 files**; architecture and localization checks, production build and V8 gates passed (statements 76.46%, branches 77.62%, functions 61.73%, lines 79.45%). Shared catalogs cover 738 keys alongside explicit feature-owned bilingual text. Initial production bundle is 490.00 kB, below the unchanged warning budget.
- Final browser regression: **232 passed** in Chromium/WebKit, with zero skipped, unexpected or flaky cases. This includes 20 Thai cases plus existing account/SMTP, withdrawal, advanced search, saved preferences, companies, discovery, recommendations, messages, résumés, interviews, scorecards, analytics, administration, accessibility and responsive workflows. The earlier per-feature counts below retain their separate checkpoint scope.
- Messaging acceptance: **12 passed** in Chromium/WebKit at390px and1440px. The strengthened combined run passed **38 cases**, including all messaging cases plus withdrawal/interviews/general hiring. This covers real participant exchange, generic alert links, explicit unread/paging, terminal history, literal markup, 2,000-unit rendering, lost-response/reload same-ID replay, blocked storage and real sign-out draft clearing. PostgreSQL tests cover concurrency, rollback and insertion-time inbox ordering. See [Application messaging](APPLICATION_MESSAGING.md) and its separate 47-file manifest.
- Recommendation acceptance: **8 passed** in Chromium/WebKit at390px and1440px, using real preference/profile/job/application writes. Explicit off/on, cold-start/error states, score/reason rendering, same-currency distinction, saved jobs, apply/exclusion and current-profile refresh are verified. Domain/database tests additionally cover exact ranking, pagination, literal keywords, score caps and one-sided salary bounds. See [Job recommendations](JOB_RECOMMENDATIONS.md) for the 33-file checkpoint manifest.
- Recommendation-checkpoint combined regression: **26 passed**, re-running recommendation and discovery acceptance with general hiring/auth/publishing/moderation workflows on Chromium/WebKit. Existing discovery settings and role boundaries remain intact.
- Discovery acceptance: **8 passed** in Chromium/WebKit at 390px and1440px. Real settings opt-in/off across candidate/employer browser sessions, URL filters/reload, safe response keys, revoked direct access/stale-card removal and role/error/empty recovery are verified. See [Candidate discovery](CANDIDATE_DISCOVERY.md) for consent boundaries and the separate 30-file manifest.
- Discovery-checkpoint combined regression: **26 passed**, re-running all eight discovery cases together with company following and general hiring/auth/moderation. Additional phone/desktop viewport/header checks pass; phone WebKit viewport was visually inspected.
- Company acceptance: **8 passed** in Chromium/WebKit at 390px and 1440px, covering public profiles, explicit future alerts, private list, persisted preference/off/unfollow, empty/retry states and failed-save checkbox recovery. Database tests verify shared saved-search dedupe, no backfill, concurrent publication and transactional rollback. See [Company following](COMPANY_FOLLOWING.md) for the separate 44-file checkpoint manifest.
- Company-checkpoint shared regression: **26 passed** in Chromium/WebKit for advanced search, saved searches at four viewport sizes and general hiring/auth/moderation workflows. Company changes preserve the shared publication path and job links.
- Account browser workflows: **8 passed** in Chromium/WebKit at 390px and 1440px, using actual Java SMTP delivery to isolated local Mailpit. Verification/replay, recovery, UTF-8 password limits, access/refresh revocation, sign-in and authenticated password changes were exercised.
- Withdrawal browser workflows: **8 passed** in Chromium/WebKit at 390px and 1440px. Confirmation/cancel, retained timeline, active interview cancellation, employer filtering/notification and deliberate conflict/retry were exercised.
- Advanced-search browser workflows: **8 passed** in Chromium/WebKit at 390px and 1440px. Stored arrangements, every URL filter, salary sorting, reload, saved prefill/results, matching alert delivery and invalid-input handling were exercised. A mobile sticky-panel obstruction was reproduced and corrected with the same browser regression. See [Advanced job search](ADVANCED_JOB_SEARCH.md).
- Search-checkpoint regression: **34 passed** in Chromium/WebKit for general hiring, the six prior flow fixes and saved searches (four saved-search viewport sizes). The [57-file search manifest](ADVANCED_JOB_SEARCH.md#checkpoint-file-manifest) preserves the earlier checkpoint's separate manifest.
- Saved-preference acceptance: **8 passed** in Chromium/WebKit at phone/desktop sizes with actual local SMTP verification/job email, explicit opt-in/off, persisted frequency and real stale-edit recovery. Shared-mail/search regression: **34 passed** across account, advanced-search, saved-search and general hiring suites. UTC daily/weekly maturity and cancellation/deduplication are covered by database tests; see [Saved-search preferences](SAVED_SEARCH_PREFERENCES.md).
- Existing hiring browser regression: **34 passed** in Chromium/WebKit for authentication/applications/moderation, interview/calendar/reschedule, scorecards and analytics. Strengthened résumé-retention/download assertions also passed in one separate database integration test after the full backend run.
- All four Compose configuration checks passed: default, development, verification and optional mail profile. New production container images/deployments were not built or started as part of this checkpoint.
- Browser CI now provisions Mailpit and enables only local SMTP delivery; workflow YAML syntax/job scope passed local validation. Hosted Actions was not run. See [the 57-file checkpoint manifest](FEATURE_IMPLEMENTATION.md) for exact changes and verification boundaries.
- Historical six-flow browser and responsive results remain in [FLOW_COMPLETION.md](FLOW_COMPLETION.md); they do not certify the new account features.
- Completion audit: all ten acceptance slices and their required local checks are complete. No feature implementation remains pending under this goal. Commit, push, deployment, applying migrations to an existing deployed database and external SMTP-provider configuration remain separate operational actions.
