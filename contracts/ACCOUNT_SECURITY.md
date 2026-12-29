# Account security and email delivery

Flyway V12 adds account actions, a transactional email outbox, email verification timestamps and credential session versions. Existing accounts remain unverified; they are not blocked from the existing job workflows. Verification is an explicit account status, not a new hiring permission.

## API and browser flows

All responses use `ApiResponse<T>`. Public auth operations have no bearer requirement in OpenAPI.

| Endpoint | Access | Behavior |
|---|---|---|
| `GET /api/account/security` | Authenticated | Own `email`, `verified`, latest verification `deliveryState` only |
| `POST /api/account/verification` | Authenticated | Queue a new verification email; `data.queued=false` for verified, banned or throttled accounts |
| `POST /api/auth/verify-email` | Public | `{token}`; consume an unexpired verification link once |
| `POST /api/auth/password/request` | Public | `{email}`; identical success response for unknown, banned, throttled and eligible addresses; no token returned |
| `POST /api/auth/password/reset` | Public | `{token,password}`; consume a recovery link and revoke all previous sessions atomically |
| `POST /api/account/password` | Authenticated | `{currentPassword,password}`; verify current password, save replacement and revoke all previous sessions atomically |

Registration queues verification in the account transaction. `/account/security` shows verification/delivery state, refresh/resend controls and the password-change form for each role. Login links to `/auth/forgot-password`. Mail links open `/auth/verify-email#token=…` or `/auth/reset-password#token=…`; fragment values are not sent in HTTP request URLs. The verification page requires a button click, so opening the link alone does not consume it. Invalid/used/expired links return 400 and offer a path to request another. Successful reset/change clears the browser session and requires sign-in again.

New passwords require at least eight Java/JavaScript string characters and at most **72 UTF-8 bytes**, matching the configured BCrypt encoder. Thai letters commonly occupy three bytes. The server enforces the rule for registration, reset and change; the UI checks it before submitting. No password is truncated.

## Tokens and concurrent updates

- Action tokens use 32 random bytes, URL-safe encoding, purpose-bound SHA-256 hashes at rest, and single atomic consumption. Verification expires after 24 hours; recovery after 30 minutes.
- Per-account, per-purpose requests are limited to once per minute. Resending invalidates previous unused links and scrubs superseded queued mail. It does not silently refresh an old link's expiry.
- Password updates serialize on the user row, increment `session_version`, revoke refresh records and invalidate outstanding recovery actions in the same transaction. JWTs carry the version; both access and refresh validation reject older versions. Legacy tokens without this claim use version zero.
- Account responses never expose hashes, action tokens, outbox bodies, leases or SMTP credentials. Anonymous recovery success does not establish that an account exists.

## SMTP and outbox

Emails enter the outbox in the triggering transaction. The scheduler leases one item at a time with `FOR UPDATE SKIP LOCKED`, sends SMTP outside that transaction, then acknowledges only the matching lease. Failed attempts use exponential backoff, up to five attempts. Expired leases are recoverable. Successful, exhausted or expired messages have their private bodies scrubbed; expiry cleanup runs even when delivery is disabled.

SMTP is at least once: a process crash after SMTP accepts a message but before acknowledgement can cause a duplicate email. Single-use token consumption still prevents duplicate account actions. `SENT` means the configured SMTP server accepted the send, not proof of delivery to a recipient's inbox. No applicant, interview or saved-search emails are enabled by this account feature.

Delivery is disabled by default (`EMAIL_DELIVERY_ENABLED=false`). Configure the deployment before enabling it:

| Variable | Meaning |
|---|---|
| `PUBLIC_APP_URL` | Browser origin, HTTPS in production; loopback HTTP allowed for local development. No credentials, subpath, query or fragment |
| `MAIL_FROM` | Sender address accepted by your SMTP provider |
| `SMTP_HOST`, `SMTP_PORT` | SMTP connection target |
| `SMTP_USER`, `SMTP_PASSWORD` | Provider credentials, supplied outside version control |
| `SMTP_AUTH`, `SMTP_STARTTLS` | Enable as required by the provider; local Mailpit defaults to false |
| `MAIL_POLL_MS` | Scheduler delay, default 5000 ms |

The SMTP adapter uses five-second connection/read/write timeouts. `.env.example` is a Compose template: `mailpit:1025` is reachable from the backend container. Direct Maven runs default to `localhost:1125`; PowerShell must receive environment variables explicitly (Spring does not load the root `.env` automatically).

For local capture, start `docker compose --profile mail up -d mailpit`. SMTP is bound only to `127.0.0.1:1125`; the Mailpit inbox is at `http://127.0.0.1:8125`. Enable delivery and use `SMTP_HOST=127.0.0.1`, `SMTP_PORT=1125` for a directly launched backend. Local capture sends no mail to external recipients. Keep the production `PUBLIC_APP_URL` aligned with the externally reachable frontend origin.

## Verification

`AccountIntegrationTest` uses only isolated `jobsdb_test` and covers privacy, purpose confusion, replay, expiry/resend, concurrent verification, credential revocation, lease ownership and retry/body scrubbing. `AccountSecurityUseCaseTest`, `AccountTokensTest`, `PasswordRulesTest`, `PasswordHashAdapterTest` and `MailDispatcherTest` cover rules and adapter behavior. Frontend component/rule tests cover pending writes, retry, confirmation and UTF-8 boundaries.

`frontend/e2e/account-security-workflows.spec.ts` requires the local Mailpit sink plus `EMAIL_DELIVERY_ENABLED=true`, `SMTP_HOST=127.0.0.1`, `SMTP_PORT=1125`, `PUBLIC_APP_URL=http://127.0.0.1:4207` and the isolated database variables from [TESTING.md](TESTING.md). It exercises actual Java SMTP delivery and browser verification/recovery/change on desktop and phone widths. Do not run fixture-writing browser tests concurrently with database integration tests. Current measured results are recorded in [FEATURE_ROADMAP.md](FEATURE_ROADMAP.md).
