# Candidate application withdrawal

Flyway V13 adds `WITHDRAWN` to application and timeline status constraints. It retains all existing rows, submission snapshots, résumé attachments, interview revisions and scorecard data.

## API and rules

`POST /api/applications/{id}/withdraw` requires `ROLE_JOB_SEEKER` and ownership. Send `{ "expectedStatus": "SUBMITTED" }` (or `REVIEWING`). The response is `ApiResponse<ApplicationView>` with status `WITHDRAWN`.

- Only `SUBMITTED` and `REVIEWING` can be withdrawn. Withdrawn, rejected and hired applications are terminal. Wrong owner/role returns 403, missing application 404, absent authentication 401, missing/malformed expected status 400, stale or terminal status 409.
- Withdrawal takes the same application row lock used by interview and scorecard writes, then compares the observed status. Concurrent employer changes or withdrawals cannot silently overwrite the new status.
- The status update and one timeline event are transactional. The event records the candidate as actor internally; candidate views continue to redact actor identifiers and employer internal notes.
- Every `PROPOSED` or `CONFIRMED` interview becomes `CANCELLED`, increments its version and captures a revision. Prior slots remain in revision history; the cancelled current version clears the selected slot. Completed, no-show, declined and previously cancelled rounds remain unchanged.
- The employer receives private in-app withdrawal and active-interview cancellation alerts in the same transaction. A failed notification or revision write rolls back the entire withdrawal. No external email is sent.
- The existing unique candidate/job application remains. Withdrawal cannot be undone and does not permit reapplication. Original profile and résumé submissions remain available under the existing ownership rules.
- Analytics retain withdrawn applications in the submission cohort and recorded funnel history. `currentStatuses` adds a fifth entry, `WITHDRAWN`, so current counts still account for the whole cohort. Withdrawal is not a rejection or hire.

## UI

My applications shows the action only for eligible states. The inline confirmation explains irreversibility, interview cancellation, employer notification and retained history. Confirmation serializes pending writes; cancellation makes no request. A failed request retains the confirmation with reload/retry guidance. Success reloads the list and any open timeline. Employer applicants can filter `WITHDRAWN`; terminal applications have no employer transition choices. The new confirmation and feedback support EN/TH; completing every older screen's translation remains roadmap task 10.

## Verification

Unit tests exercise owner/stale/terminal rules, interview cancellation and duplicate submission guards. Database integration tests cover preservation, notification rollback, concurrent one-winner withdrawal and rejected reapplication/interview scheduling. Browser tests in `withdrawal-workflows.spec.ts` exercise confirmation/cancel/success/history, employer visibility and a deliberate conflict/retry at phone and desktop widths. See [FEATURE_ROADMAP.md](FEATURE_ROADMAP.md) for measured results and current status.
