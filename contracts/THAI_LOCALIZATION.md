# Thai localization

The selected EN/TH language covers public, candidate, employer and administrator screens, forms, actions, loading/empty states, role and workflow statuses, validation, system feedback and accessible names. Language changes update the current screen without reloading or clearing a form. The document's `lang` attribute follows the selection.

## Presentation boundaries

- `LanguageService` owns the preference, the catalog lookup and cached native `Intl` formatters. `TranslatePipe`, `LocaleDatePipe` and `LocaleNumberPipe` update existing screens. Existing explicit `language.text(en,th)` calls remain supported; stored bilingual notices can switch back to English.
- Long descriptions used by one lazy feature stay in that feature's explicit bilingual calls. Shared labels and system messages stay in the common catalogs, keeping the initial bundle below the existing warning budget without changing thresholds.
- Normal preference storage persists across reloads. Missing/unsupported or unreadable preferences fall back to English. A blocked write still allows the current session to use Thai; reloading falls back to English if storage remains blocked.
- Thai dates use `th-TH` with Buddhist years; English dates use `en-US` with Gregorian years. Date-only values retain their calendar day. Explicit UTC report formatting and browser-local interview timezones remain distinct. API values, date input values and UTC cohort filters remain ISO/Gregorian.
- Numbers use the chosen locale and requested precision, including salary ranges, counts and analytics. Thai locale uses its standard Latin digits and grouping. Currency codes are preserved; localization performs no currency conversion.
- Names, job descriptions, profile text, skills/language entries, filenames, emails, URLs, identifiers, internal notes, private scorecard feedback and conversation bodies remain user content. They are rendered through Angular text bindings and never sent through an automatic DOM translator.
- `SystemMessagePipe` is restricted to system errors. Known messages have explicit translations; unknown English diagnostics receive a generic Thai retry message. Switching back to English restores the original diagnostic. This does not change the API envelope or validation protocol.
- Notifications translate known titles and fixed text. Recognized application/job-match formats preserve the inserted job title, even when it contains status-like text. Legacy company alerts concatenate two arbitrary names without structured fields: the Thai summary asks the recipient to open the actual company/job details rather than guessing a delimiter inside either name. Unsupported notification formats use a localized details prompt; English shows the original server message.
- The legacy personal-info section now renders the actual profile summary or its localized empty state instead of fabricating a developer biography.

## Contributor checks

`npm.cmd run check:i18n` parses Angular templates and checks raw English text/accessibility attributes, literal translation keys, static label metadata and accidental use of fixed-locale date/number pipes. It runs before unit tests, coverage and production builds alongside the architecture check. Brand names, language autonyms, technical format names and currency codes have narrow exemptions. This source check supplements browser coverage; it cannot infer arbitrary user content or all computed labels.

Add static strings to `core/i18n/th.catalog.ts`, preserve explicit request/select values and translate only their displayed labels. `bilingual.catalog.ts` covers existing source-owned bilingual notices. Keep user-authored fields outside system-message fallbacks.

## Local verification checkpoint

2026-12-01, local Windows / Java 21.0.11 / Node 24.18.0 (the repository's Docker/CI target remains Node 22):
- Frontend: **306 tests in 70 files passed**; production build, architecture checks and localization checks passed. The gate scans **57 components / 738 catalog keys**, alongside explicit feature-owned bilingual text. V8 gates passed: statements **76.46%**, branches **77.62%**, functions **61.73%**, lines **79.45%**. Initial production bundle: **490.00 kB**, below the unchanged 500 kB warning budget.
- Browser: **232 cases passed** in the complete Chromium/WebKit run, including **20 Thai cases** at 390px/1440px plus the existing English workflows and responsive matrix. The same final product source was used throughout this successful run. Real API writes cover publication, saved-search validation/saves, messages, interview dates and private scorecard drafts, with reversible language changes and preserved user text.
- Preference-read failure and stale-language notices were reproduced with failing tests before their fixes. Unit/browser checks cover unsupported/blocked preferences, unknown system-error fallbacks, Buddhist/Gregorian years, numeric precision, malformed dates/timezones and HTML-like user text remaining literal.
- Backend evidence is retained from the unchanged task-9 source: Maven `verify` passed **239 tests**, including **81 PostgreSQL integration tests**, without failures/errors/skips, with JaCoCo gates passing. This localization continuation did not rerun or change backend source/schema. Browser checks used isolated PostgreSQL 17 / `jobsdb_test` and local Mailpit only.
- Screenshots were inspected separately from structural/flow assertions: readable Thai and preserved user data in candidate messages, employer applicant review and scorecards at phone/desktop sizes. Full-page captures of a scrolled page can place fixed elements within the stitched image; this is distinct from viewport overflow.
- Documentation links and changed-line whitespace checks passed. No dependencies or test/coverage/bundle budgets were raised or lowered. No external SMTP provider, hosted Actions, Firefox refresh, new production containers or deployment was exercised in this continuation; the result is local feature completion.

Logs: `frontend/tmp/flow-completion/thai-final-{build,coverage}.log`, `frontend/tmp/flow-completion/all-features-browser.log`; browser report `frontend/playwright-report/`. Prior backend evidence: `backend/target/messaging-verification.log`. These generated local artifacts are not committed.

## Checkpoint file manifest

Edited **78 files** (+12 added, 66 modified) for task 10. Modified includes earlier feature files already present at this task's start, including untracked files; this is an incremental task manifest, not the entire working-tree diff. Temporary read-only migration helpers were removed after applying the reviewed changes. No backend source, schema, dependency versions, commit, push or deployment changed in this localization task.

| File | Action |
|---|---|
| [AGENTS.md](../AGENTS.md) | Modified |
| [README.md](../README.md) | Modified |
| [contracts/FEATURE_ROADMAP.md](FEATURE_ROADMAP.md) | Modified |
| [contracts/README.md](README.md) | Modified |
| [contracts/TESTING.md](TESTING.md) | Modified |
| [contracts/THAI_LOCALIZATION.md](THAI_LOCALIZATION.md) | Added |
| [frontend/README.md](../frontend/README.md) | Modified |
| [frontend/e2e/thai-localization-workflows.spec.ts](../frontend/e2e/thai-localization-workflows.spec.ts) | Added |
| [frontend/package.json](../frontend/package.json) | Modified |
| [frontend/scripts/audit-i18n.mjs](../frontend/scripts/audit-i18n.mjs) | Added |
| [frontend/src/app/app.html](../frontend/src/app/app.html) | Modified |
| [frontend/src/app/app.ts](../frontend/src/app/app.ts) | Modified |
| [frontend/src/app/core/i18n/bilingual.catalog.ts](../frontend/src/app/core/i18n/bilingual.catalog.ts) | Added |
| [frontend/src/app/core/i18n/language.service.spec.ts](../frontend/src/app/core/i18n/language.service.spec.ts) | Added |
| [frontend/src/app/core/i18n/language.service.ts](../frontend/src/app/core/i18n/language.service.ts) | Modified |
| [frontend/src/app/core/i18n/locale-date.pipe.ts](../frontend/src/app/core/i18n/locale-date.pipe.ts) | Added |
| [frontend/src/app/core/i18n/locale-number.pipe.ts](../frontend/src/app/core/i18n/locale-number.pipe.ts) | Added |
| [frontend/src/app/core/i18n/localization.spec.ts](../frontend/src/app/core/i18n/localization.spec.ts) | Added |
| [frontend/src/app/core/i18n/notification-text.pipe.ts](../frontend/src/app/core/i18n/notification-text.pipe.ts) | Added |
| [frontend/src/app/core/i18n/system-message.pipe.ts](../frontend/src/app/core/i18n/system-message.pipe.ts) | Added |
| [frontend/src/app/core/i18n/th.catalog.ts](../frontend/src/app/core/i18n/th.catalog.ts) | Added |
| [frontend/src/app/core/i18n/translate.pipe.ts](../frontend/src/app/core/i18n/translate.pipe.ts) | Added |
| [frontend/src/app/core/layout/footer/footer.component.ts](../frontend/src/app/core/layout/footer/footer.component.ts) | Modified |
| [frontend/src/app/core/layout/navbar/navbar.component.ts](../frontend/src/app/core/layout/navbar/navbar.component.ts) | Modified |
| [frontend/src/app/core/layout/sidebar/sidebar.component.ts](../frontend/src/app/core/layout/sidebar/sidebar.component.ts) | Modified |
| [frontend/src/app/core/notifications/notification-badge.component.ts](../frontend/src/app/core/notifications/notification-badge.component.ts) | Modified |
| [frontend/src/app/features/admin/applications/applications.component.ts](../frontend/src/app/features/admin/applications/applications.component.ts) | Modified |
| [frontend/src/app/features/admin/applications/delete-application-dialog.component.ts](../frontend/src/app/features/admin/applications/delete-application-dialog.component.ts) | Modified |
| [frontend/src/app/features/admin/dashboard/dashboard.component.ts](../frontend/src/app/features/admin/dashboard/dashboard.component.ts) | Modified |
| [frontend/src/app/features/admin/jobs/jobs.component.ts](../frontend/src/app/features/admin/jobs/jobs.component.ts) | Modified |
| [frontend/src/app/features/admin/users/ban-dialog/ban-dialog.component.ts](../frontend/src/app/features/admin/users/ban-dialog/ban-dialog.component.ts) | Modified |
| [frontend/src/app/features/admin/users/users.component.ts](../frontend/src/app/features/admin/users/users.component.ts) | Modified |
| [frontend/src/app/features/auth/account-security/account-security.component.spec.ts](../frontend/src/app/features/auth/account-security/account-security.component.spec.ts) | Modified |
| [frontend/src/app/features/auth/account-security/account-security.component.ts](../frontend/src/app/features/auth/account-security/account-security.component.ts) | Modified |
| [frontend/src/app/features/auth/login/login.component.ts](../frontend/src/app/features/auth/login/login.component.ts) | Modified |
| [frontend/src/app/features/auth/register-employer/register-employer.component.ts](../frontend/src/app/features/auth/register-employer/register-employer.component.ts) | Modified |
| [frontend/src/app/features/auth/register-job-seeker/register-job-seeker.component.ts](../frontend/src/app/features/auth/register-job-seeker/register-job-seeker.component.ts) | Modified |
| [frontend/src/app/features/companies/companies.component.ts](../frontend/src/app/features/companies/companies.component.ts) | Modified |
| [frontend/src/app/features/companies/company.component.ts](../frontend/src/app/features/companies/company.component.ts) | Modified |
| [frontend/src/app/features/companies/following.component.ts](../frontend/src/app/features/companies/following.component.ts) | Modified |
| [frontend/src/app/features/employer/analytics/analytics.component.ts](../frontend/src/app/features/employer/analytics/analytics.component.ts) | Modified |
| [frontend/src/app/features/employer/applicants/applicants.component.ts](../frontend/src/app/features/employer/applicants/applicants.component.ts) | Modified |
| [frontend/src/app/features/employer/candidates/candidates.component.ts](../frontend/src/app/features/employer/candidates/candidates.component.ts) | Modified |
| [frontend/src/app/features/employer/dashboard/dashboard.component.ts](../frontend/src/app/features/employer/dashboard/dashboard.component.ts) | Modified |
| [frontend/src/app/features/employer/manage-jobs/manage-jobs.component.ts](../frontend/src/app/features/employer/manage-jobs/manage-jobs.component.ts) | Modified |
| [frontend/src/app/features/employer/post-job/post-job.component.ts](../frontend/src/app/features/employer/post-job/post-job.component.ts) | Modified |
| [frontend/src/app/features/employer/scorecard/scorecard.component.ts](../frontend/src/app/features/employer/scorecard/scorecard.component.ts) | Modified |
| [frontend/src/app/features/employer/settings/settings.component.ts](../frontend/src/app/features/employer/settings/settings.component.ts) | Modified |
| [frontend/src/app/features/home/home.component.ts](../frontend/src/app/features/home/home.component.ts) | Modified |
| [frontend/src/app/features/interviews/interviews.component.ts](../frontend/src/app/features/interviews/interviews.component.ts) | Modified |
| [frontend/src/app/features/job-seeker/my-applications/my-applications.component.ts](../frontend/src/app/features/job-seeker/my-applications/my-applications.component.ts) | Modified |
| [frontend/src/app/features/job-seeker/profile/profile.component.ts](../frontend/src/app/features/job-seeker/profile/profile.component.ts) | Modified |
| [frontend/src/app/features/job-seeker/profile/sections/education/education.component.ts](../frontend/src/app/features/job-seeker/profile/sections/education/education.component.ts) | Modified |
| [frontend/src/app/features/job-seeker/profile/sections/expected-salary/expected-salary.component.ts](../frontend/src/app/features/job-seeker/profile/sections/expected-salary/expected-salary.component.ts) | Modified |
| [frontend/src/app/features/job-seeker/profile/sections/languages/languages.component.ts](../frontend/src/app/features/job-seeker/profile/sections/languages/languages.component.ts) | Modified |
| [frontend/src/app/features/job-seeker/profile/sections/personal-info/personal-info.component.ts](../frontend/src/app/features/job-seeker/profile/sections/personal-info/personal-info.component.ts) | Modified |
| [frontend/src/app/features/job-seeker/profile/sections/skills/skills.component.ts](../frontend/src/app/features/job-seeker/profile/sections/skills/skills.component.ts) | Modified |
| [frontend/src/app/features/job-seeker/profile/sections/work-experience/work-experience.component.ts](../frontend/src/app/features/job-seeker/profile/sections/work-experience/work-experience.component.ts) | Modified |
| [frontend/src/app/features/job-seeker/profile/work-experience-editor.component.ts](../frontend/src/app/features/job-seeker/profile/work-experience-editor.component.ts) | Modified |
| [frontend/src/app/features/job-seeker/recommendations/recommendations.component.ts](../frontend/src/app/features/job-seeker/recommendations/recommendations.component.ts) | Modified |
| [frontend/src/app/features/job-seeker/resumes/resumes.component.ts](../frontend/src/app/features/job-seeker/resumes/resumes.component.ts) | Modified |
| [frontend/src/app/features/job-seeker/saved-jobs/saved-jobs.component.ts](../frontend/src/app/features/job-seeker/saved-jobs/saved-jobs.component.ts) | Modified |
| [frontend/src/app/features/job-seeker/saved-searches/saved-searches.component.ts](../frontend/src/app/features/job-seeker/saved-searches/saved-searches.component.ts) | Modified |
| [frontend/src/app/features/job-seeker/settings/settings.component.ts](../frontend/src/app/features/job-seeker/settings/settings.component.ts) | Modified |
| [frontend/src/app/features/jobs/job-actions.component.ts](../frontend/src/app/features/jobs/job-actions.component.ts) | Modified |
| [frontend/src/app/features/jobs/job-detail/job-detail.component.ts](../frontend/src/app/features/jobs/job-detail/job-detail.component.ts) | Modified |
| [frontend/src/app/features/jobs/job-list/job-filter/job-filter.component.ts](../frontend/src/app/features/jobs/job-list/job-filter/job-filter.component.ts) | Modified |
| [frontend/src/app/features/jobs/job-list/job-list.component.ts](../frontend/src/app/features/jobs/job-list/job-list.component.ts) | Modified |
| [frontend/src/app/features/messages/messages.component.ts](../frontend/src/app/features/messages/messages.component.ts) | Modified |
| [frontend/src/app/features/notifications/notifications.component.ts](../frontend/src/app/features/notifications/notifications.component.ts) | Modified |
| [frontend/src/app/shared/pipes/salary-range.pipe.spec.ts](../frontend/src/app/shared/pipes/salary-range.pipe.spec.ts) | Modified |
| [frontend/src/app/shared/pipes/salary-range.pipe.ts](../frontend/src/app/shared/pipes/salary-range.pipe.ts) | Modified |
| [frontend/src/app/shared/pipes/time-ago.pipe.ts](../frontend/src/app/shared/pipes/time-ago.pipe.ts) | Modified |
| [frontend/src/app/shared/ui/job-arrangement-fields.component.ts](../frontend/src/app/shared/ui/job-arrangement-fields.component.ts) | Modified |
| [frontend/src/app/shared/ui/modal/modal.component.ts](../frontend/src/app/shared/ui/modal/modal.component.ts) | Modified |
| [frontend/src/app/shared/ui/pagination/pagination.component.ts](../frontend/src/app/shared/ui/pagination/pagination.component.ts) | Modified |
| [frontend/src/app/shared/ui/resume-download.component.ts](../frontend/src/app/shared/ui/resume-download.component.ts) | Modified |
| [frontend/src/app/shared/ui/toast/toast.component.ts](../frontend/src/app/shared/ui/toast/toast.component.ts) | Modified |
