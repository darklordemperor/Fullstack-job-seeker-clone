# Application messaging

Task 9 checkpoint, 2026-12-01. Java 21 / Spring Boot 4, Angular 21 / TypeScript and PostgreSQL 17 remain the project stack.

## User flow

Candidates open **Messages** from an application or account/mobile navigation at `/job-seeker/messages?applicationId=...`. Employers open the corresponding applicant link or `/employer/messages?applicationId=...`. Inbox links and generic notifications open the exact application conversation.

An application already defines the two participants; there is no arbitrary-user chat, discovery-based invitation or public message URL. Empty owned conversations can be opened before the first send. The inbox lists only applications with messages and shows each thread's unread count plus the total incoming unread count across all owned threads.

Messages render as plain text with preserved newlines. The page displays each fetched page oldest first, while page1 contains the latest messages and higher pages contain older history. Opening/refreshing does not mark anything read. **Mark displayed messages read** explicitly advances only the viewer's own read watermark.

New messages require SUBMITTED or REVIEWING and two active accounts with their expected candidate/employer roles. An existing active application may keep messaging after its job closes. REJECTED, HIRED and WITHDRAWN applications retain read-only history. A counterpart ban/role change also prevents new sends; the authenticated remaining participant can still read existing history. Normal security blocks a banned caller.

A failed/unconfirmed send retains its ID and body for retry; it cannot silently turn into a different message. Explicit draft discard explains that delivery may already have succeeded. Confirmed messages are immutable. There are no attachments, edits, deletes, email or live streaming; explicit/window-focus refresh loads updates.

## Permissions and safe responses

Every read/write is scoped to the authenticated candidate or job owner. Missing and nonmember application IDs return404. Role-prefix security rejects wrong-role accounts before the use case. Candidate-facing data never includes private employer notes, actor IDs, scorecards or private résumé data.

Message fields are exactly `id,sequence,sender,body,createdAt`, where sender is CANDIDATE or EMPLOYER. Sender account IDs and client retry keys remain internal. Thread metadata contains application/job identity, job/company display text, submitted candidate-name display, current status/sendability, the viewer's own read position/unread count and latest message time. Candidate-name fallback is only a display placeholder for missing legacy snapshots; no snapshot is fabricated and the current profile is not substituted.

The two participants can of course read the message content they exchange. Notifications copy none of that body: `APPLICATION_MESSAGE` uses a fixed generic title/body and an owned conversation link. Notification read status and message read status are separate explicit actions.

## API

All endpoints use `ApiResponse<T>`, `Cache-Control: no-store` and the authenticated principal; no sender/recipient ID is accepted from a request. The role placeholder below is `job-seeker` or `employer`, enforced by Spring Security.

| Method | Path | Contract |
|---|---|---|
| GET | `/api/{role}/messages?page=0&size=8` | `{threads:{content,totalElements,totalPages,page},unreadCount}`; own nonempty threads, latest insertion-time/application order; size1..20 |
| GET | `/api/{role}/applications/{id}/messages?page=0&size=20` | `{thread,messages:{content,totalElements,totalPages,page}}`; newest sequence first; size1..50 |
| POST | same conversation path | `{clientMessageId:UUID,body:string}`; returns original safe message for an identical retry |
| PUT | conversation path + `/read` | `{throughSequence:long}` in0..latest; returns updated own thread and latest20-message page |

Pages are zero-based and clamped nonnegative; malformed parameter types return400. Bodies normalize CRLF to LF and strip surrounding whitespace. Nonempty plain text is limited to2,000 UTF-16 units by the application/UI (the database also bounds character length); newline/tab are allowed and unsupported controls rejected. Request DTO validation also bounds the raw body.

Same application/sender/clientMessageId plus the same normalized body returns the original message, sequence and timestamp, with no additional notification. A changed body conflicts409. Authorized retries of an already-recorded message still return that original record after the conversation becomes read-only. New sends to read-only conversations conflict409.

## Persistence and concurrency

Flyway [V18](../backend/src/main/resources/db/migration/V18__application_messaging.sql) adds `application_messages`, `application_message_reads`, indexes, sequence/idempotency uniqueness and the additive notification kind. There is no historical backfill.

`MessagingUseCase` locks the application row before a send's idempotency lookup/sequence allocation or a read-watermark mutation. This is the same row used by application/interview lifecycle writes. Concurrent repeated keys produce one record; distinct keys get unique ordered per-application sequences. Message insertion and the opposite-party notification join one transaction; notification failure rolls both back.

Creation time uses PostgreSQL `clock_timestamp()` at insertion rather than transaction-start `now()`. A deterministic two-transaction regression reproduced reversed inbox ordering when an earlier-started transaction inserted last; the adapter correction passes that test without rewriting historical rows.

Own read positions use an upsert with `greatest(previous,requested)` and cannot exceed the current latest sequence. Unread counts include only incoming messages above that watermark. Reading an older page therefore leaves later arrivals unread. No counterpart read receipt or identity is exposed.

Application deletion cascades messages and read positions. Existing notification history may retain a link whose application is now unavailable, matching the existing inbox policy. Read snapshots use repeatable-read transactions; offset pages can shift when new messages arrive, so refresh returns current results rather than a frozen history export.

## Browser retry drafts

An unconfirmed send stores its UUID/body in sessionStorage under the current user/application key. Reloading restores that exact pending operation. Successful acknowledgement removes the draft; sign-out/account switch clears message drafts. Ordinary message history is not copied to permanent localStorage.

When storage is blocked, retry remains available in memory on the current page. The UI explicitly reports that a reload would lose the retry ID; it does not promise reload recovery in that state. A deliberate discard clears only the pending retry draft, not any message already delivered.

SignalStore invalidates former-session, former-thread and stale query results. Pending writes block duplicate clicks. Read requests cannot leave the busy flag stuck if refresh replaces their view. Error paths retain the confirmed read state and never fabricate successful delivery or empty conversations.

## Verification

- Full Maven `verify`: **239 tests passed**, zero failures/errors/skips, including **81 PostgreSQL integration tests** against isolated `jobsdb_test`; JaCoCo business coverage gates pass.
- Nine messaging database tests cover participant/role/privacy boundaries, plain text/validation, explicit monotonic unread state, generic alerts, same/distinct-key concurrency, stable sequence pagination, notification-failure rollback/retry, terminal replay, bans, existing closed jobs, owner inbox paging, cascade deletion, OpenAPI and insertion-time ordering.
- Frontend **297 tests in68 files passed**, architecture checks, production build and V8 gates pass: statements75.93%, branches76.60%, functions61.13%, lines78.50%. Tests cover normalization, HTTP field mapping, pending scope/corruption/blocked storage, reload replay, duplicate clicks, read/query races and disposal.
- Dedicated Chromium/WebKit acceptance: **12 passed** at390px and1440px. Real candidate/employer sessions exchange Thai/markup as literal text, follow alerts, mark messages read explicitly, retain terminal history, retry a successful write after a deliberately lost response/reload, clear private drafts on real logout and preserve newer unread messages when marking an older page.
- Phone and desktop WebKit viewport screenshots were inspected for navigation, thread/message cards, plain markup and read controls; no horizontal-overflow assertions fail.
- Expanded combined regression: **38 passed** in Chromium/WebKit, including all12 messaging cases again, eight withdrawal cases, eight interview/calendar/reschedule cases and ten general hiring/auth/moderation cases. This run also verifies the2,000-unit UI boundary and blocked-storage retry explanation.
- Initial fixture assertions were corrected to compare the employer's global unread count against its observed baseline and to open the candidate's original application by stable ID when other workflows move it off page1. No ownership, ranking or read-state assertion was weakened.
- The insertion-time regression and blocked-storage signaling test were observed failing before the corresponding corrections. Evidence remains in `messaging-time-before.log` and `messaging-storage-before.log`.
- Hosted CI, new production containers and deployment were not run; this feature needs no external message service or SMTP setting.

Local evidence: `backend/target/messaging-{unit,integration,verification,time-before}.log`, `frontend/tmp/flow-completion/messaging-{build,coverage,browser,regression,storage-before}.log`. Generated logs/reports/screenshots are runtime artifacts; subsequent Playwright runs replace the default report directory.

## Checkpoint file manifest

Edited **47 files** (+24 added, 23 modified, zero removed) for task9. Paths are repository-relative. This is the messaging checkpoint; earlier feature manifests and their distinct verification boundaries remain preserved separately.

| File | Action | Purpose |
|---|---|---|
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/model/ApplicationMessage.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/model/ApplicationMessage.java) | added | Participant-safe message model and sender-role enum |
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/service/MessageRules.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/service/MessageRules.java) | added | Plain-text normalization, limits and active-send rule |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/model/MessagingModels.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/model/MessagingModels.java) | added | Context, thread, inbox, command and conversation models |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/port/MessagingPort.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/port/MessagingPort.java) | added | Focused conversation persistence contract |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/messaging/MessagingUseCase.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/messaging/MessagingUseCase.java) | added | Participant checks, idempotency, application locking and read bounds |
| [backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcMessagingAdapter.java](../backend/src/main/java/com/darklordempeor/jobsdb/infrastructure/persistence/adapter/JdbcMessagingAdapter.java) | added | Owned pagination, sequences, retry lookup and read watermarks |
| [backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/MessagingController.java](../backend/src/main/java/com/darklordempeor/jobsdb/interfaces/rest/MessagingController.java) | added | Eight documented role-owned no-store endpoints |
| [backend/src/main/java/com/darklordempeor/jobsdb/domain/model/Notification.java](../backend/src/main/java/com/darklordempeor/jobsdb/domain/model/Notification.java) | changed | APPLICATION_MESSAGE kind |
| [backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/notification/NotificationPublisher.java](../backend/src/main/java/com/darklordempeor/jobsdb/application/usecase/notification/NotificationPublisher.java) | changed | Generic opposite-participant message alert |
| [backend/src/main/resources/db/migration/V18__application_messaging.sql](../backend/src/main/resources/db/migration/V18__application_messaging.sql) | added | Messages, idempotency/sequence constraints, own read state and alert kind |
| [backend/src/test/java/com/darklordempeor/jobsdb/domain/service/MessageRulesTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/domain/service/MessageRulesTest.java) | added | Text limits, normalization, controls and active states |
| [backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/messaging/MessagingUseCaseTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/messaging/MessagingUseCaseTest.java) | added | Scope, retry/conflict, read limits and pagination |
| [backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/notification/NotificationPublisherTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/application/usecase/notification/NotificationPublisherTest.java) | changed | Generic private-text-free message alert contract |
| [backend/src/test/java/com/darklordempeor/jobsdb/integration/MessagingIntegrationTest.java](../backend/src/test/java/com/darklordempeor/jobsdb/integration/MessagingIntegrationTest.java) | added | Ownership, unread, concurrency, rollback, insertion-time ordering, deletion and OpenAPI |
| [frontend/src/app/domain/messaging.model.ts](../frontend/src/app/domain/messaging.model.ts) | added | Typed safe messages, threads, inbox and pending draft |
| [frontend/src/app/domain/message.rules.ts](../frontend/src/app/domain/message.rules.ts) | added | UI plain-text normalization and bounds |
| [frontend/src/app/domain/message.rules.spec.ts](../frontend/src/app/domain/message.rules.spec.ts) | added | Literal Unicode/markup and invalid-control boundary tests |
| [frontend/src/app/domain/repositories/messaging.repository.port.ts](../frontend/src/app/domain/repositories/messaging.repository.port.ts) | added | Framework-free messaging repository |
| [frontend/src/app/data/messaging.repository.ts](../frontend/src/app/data/messaging.repository.ts) | added | Explicit role-owned HTTP paths and fields |
| [frontend/src/app/data/messaging.repository.spec.ts](../frontend/src/app/data/messaging.repository.spec.ts) | added | Role routing, request mapping, empty/error contract |
| [frontend/src/app/core/messaging/pending-message.storage.ts](../frontend/src/app/core/messaging/pending-message.storage.ts) | added | User/application-scoped browser-session retry draft storage |
| [frontend/src/app/core/messaging/pending-message.storage.spec.ts](../frontend/src/app/core/messaging/pending-message.storage.spec.ts) | added | Scope, corrupt drafts, cleanup and blocked-storage behavior |
| [frontend/src/app/core/auth/session.service.ts](../frontend/src/app/core/auth/session.service.ts) | changed | Clear private retry drafts on sign-out/account switch |
| [frontend/src/app/core/di/repository.tokens.ts](../frontend/src/app/core/di/repository.tokens.ts) | changed | Messaging injection token |
| [frontend/src/app/core/di/repository.providers.ts](../frontend/src/app/core/di/repository.providers.ts) | changed | Bind live messaging repository |
| [frontend/src/app/domain/notification.model.ts](../frontend/src/app/domain/notification.model.ts) | changed | Message alert kind |
| [frontend/src/app/domain/notification-target.ts](../frontend/src/app/domain/notification-target.ts) | changed | Strict conversation notification destinations |
| [frontend/src/app/domain/notification-target.spec.ts](../frontend/src/app/domain/notification-target.spec.ts) | changed | Conversation links and redirect rejection |
| [frontend/src/app/features/messages/messages.store.ts](../frontend/src/app/features/messages/messages.store.ts) | added | Private session-safe inbox/conversation/send/read/retry workflow |
| [frontend/src/app/features/messages/messages.store.spec.ts](../frontend/src/app/features/messages/messages.store.spec.ts) | added | Replay after reload, duplicate writes, read races and stale sessions |
| [frontend/src/app/features/messages/messages.component.ts](../frontend/src/app/features/messages/messages.component.ts) | added | Responsive inbox/history, plain messages, composer and explicit read controls |
| [frontend/src/app/features/job-seeker/job-seeker.routes.ts](../frontend/src/app/features/job-seeker/job-seeker.routes.ts) | changed | Candidate conversation route |
| [frontend/src/app/features/employer/employer.routes.ts](../frontend/src/app/features/employer/employer.routes.ts) | changed | Employer conversation route |
| [frontend/src/app/core/layout/navbar/navbar.component.ts](../frontend/src/app/core/layout/navbar/navbar.component.ts) | changed | Role-owned messaging navigation |
| [frontend/src/app/features/job-seeker/my-applications/my-applications.component.ts](../frontend/src/app/features/job-seeker/my-applications/my-applications.component.ts) | changed | Application-to-conversation links |
| [frontend/src/app/features/employer/applicants/applicants.component.ts](../frontend/src/app/features/employer/applicants/applicants.component.ts) | changed | Owned applicant conversation link |
| [frontend/e2e/messaging-workflows.spec.ts](../frontend/e2e/messaging-workflows.spec.ts) | added | Real exchange, alerts, read/paging, lost-response/reload retry and sign-out |
| [frontend/e2e/workflows.spec.ts](../frontend/e2e/workflows.spec.ts) | changed | Stable candidate application deep link across combined workflow runs |
| [README.md](../README.md) | changed | Source tree, V18, routes, API and feature guide |
| [frontend/README.md](../frontend/README.md) | changed | Shared messaging UI and private draft behavior |
| [AGENTS.md](../AGENTS.md) | changed | Participant/idempotency/transaction/read/draft constraints |
| [contracts/README.md](../contracts/README.md) | changed | Messaging contract index |
| [contracts/NOTIFICATIONS.md](../contracts/NOTIFICATIONS.md) | changed | Generic message alert, shared keys and separate read controls |
| [contracts/TESTING.md](../contracts/TESTING.md) | changed | Messaging acceptance command and verification scope |
| [contracts/HIRING_WORKFLOWS.md](../contracts/HIRING_WORKFLOWS.md) | changed | Application conversation boundary |
| [contracts/FEATURE_ROADMAP.md](../contracts/FEATURE_ROADMAP.md) | changed | Task 9 checkpoint and remaining Thai scope |
| [contracts/APPLICATION_MESSAGING.md](../contracts/APPLICATION_MESSAGING.md) | added | Contract, evidence and exact checkpoint manifest |

