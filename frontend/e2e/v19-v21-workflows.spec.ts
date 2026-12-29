import { test, expect, api, session } from './fixtures';
import { randomUUID } from 'node:crypto';

test.describe('V19-V21 hiring workflows (offers, bulk/CSV, screening, employer team)', () => {
  test('employer configures screening questions, bulk-moves, sends offer, and manages team', async ({ page, request, fixtures }) => {
    const suffix = randomUUID().slice(0, 8);
    const job = await api(request, 'POST', '/jobs', {
      title: `V19-V21 Engineer ${suffix}`,
      description: 'End-to-end verification of offers, screening, bulk actions and teams.',
      location: 'Bangkok',
      salaryMin: 90000,
      salaryMax: 130000,
      salaryCurrency: 'THB',
    }, fixtures.employer.tokens);
    await api(request, 'PATCH', `/jobs/${job.id}/status`, { status: 'ACTIVE' }, fixtures.employer.tokens);

    // 1. Configure screening questions via UI
    await session(page, fixtures.employer);
    await page.goto(`/employer/jobs/${job.id}/edit`);
    await page.getByRole('button', { name: '+ Add question', exact: true }).click();
    await page.getByLabel('Question prompt').fill('Authorized to work in Thailand?');
    await page.getByLabel('Knockout answer (optional)').fill('NO');
    await page.getByRole('button', { name: 'Save screening questions', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Screening questions saved.' })).toBeVisible();

    // 2. Candidate applies and answers screening question
    const applied = await api(request, 'POST', '/applications', { jobId: job.id }, fixtures.candidate.tokens);
    await session(page, fixtures.candidate);
    await page.goto('/job-seeker/my-applications');
    const appCard = page.locator('article').filter({ hasText: job.title });
    await appCard.getByRole('button', { name: 'View status history', exact: true }).click();
    await appCard.locator('select').first().selectOption('NO');
    await appCard.getByRole('button', { name: 'Submit screening answers', exact: true }).click();
    await expect(appCard.getByRole('status').filter({ hasText: 'Screening answers submitted.' })).toBeVisible();

    // 3. Employer sees knockout badge, bulk-moves to REVIEWING, exports CSV, and sends a job offer
    await session(page, fixtures.employer);
    await page.goto(`/employer/applicants/${job.id}`);
    await page.getByRole('checkbox', { name: 'Select applicant' }).first().check();
    await page.getByPlaceholder('Internal note for bulk update').fill('Shortlisted via bulk review');
    await page.getByRole('button', { name: 'Apply bulk update', exact: true }).click();

    await page.getByRole('button', { name: new RegExp(fixtures.candidate.email) }).click();
    await expect(page.getByText('Knockout', { exact: true })).toBeVisible();

    const csvResponse = await request.get(`http://127.0.0.1:8085/api/employer/jobs/${job.id}/applicants/export.csv`, {
      headers: { Authorization: `Bearer ${fixtures.employer.tokens.accessToken}` },
    });
    expect(csvResponse.ok()).toBe(true);
    expect(await csvResponse.text()).toContain('applicationId,applicantName');

    await page.getByRole('button', { name: '+ Send offer', exact: true }).click();
    await page.getByLabel('Monthly salary').fill('115000');
    await page.getByLabel('Start date').fill('2027-03-01');
    await page.getByLabel('Offer expires').fill('2027-02-01T12:00');
    await page.getByRole('button', { name: 'Send job offer', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Job offer sent.' })).toBeVisible();

    // 4. Candidate accepts the job offer
    await session(page, fixtures.candidate);
    await page.goto('/job-seeker/my-applications');
    const offerCard = page.locator('article').filter({ hasText: job.title });
    await offerCard.getByRole('button', { name: 'View status history', exact: true }).click();
    await offerCard.getByRole('button', { name: 'Accept offer', exact: true }).click();
    await expect(offerCard.getByRole('status').filter({ hasText: 'Offer accepted.' })).toBeVisible();

    // 5. Employer team workspace invite + revoke
    await session(page, fixtures.employer);
    await page.goto('/employer/team');
    const colleagueEmail = `teammate-${suffix}@example.com`;
    await page.getByLabel('Colleague email').fill(colleagueEmail);
    await page.getByRole('button', { name: 'Invite member', exact: true }).click();
    await expect(page.getByText(colleagueEmail)).toBeVisible();
    await page.getByRole('button', { name: 'Revoke', exact: true }).first().click();
    await expect(page.getByRole('status').filter({ hasText: 'Access revoked.' })).toBeVisible();
    expect(applied.id).toBeTruthy();
  });
});
