import { test, expect, api, session } from './fixtures';
import { randomUUID } from 'node:crypto';

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`guest returns to the requested job after login at ${viewport.width}`, async ({ page, fixtures }) => {
    await page.setViewportSize(viewport);
    await page.goto(`/jobs/${fixtures.jobId}`);
    await page.getByRole('link', { name: 'Sign in as a job seeker to apply or save' }).click();
    await expect(page).toHaveURL(/returnUrl=/);
    await page.getByLabel('Email', { exact: true }).fill(fixtures.candidate.email);
    await page.getByLabel('Password', { exact: true }).fill(fixtures.candidate.password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/jobs/${fixtures.jobId}$`));
    await expect(page.getByRole('heading', { name: 'About this opportunity' })).toBeVisible();
  });

  test(`registration retains the entered name and job destination at ${viewport.width}`, async ({ page, fixtures, request }) => {
    await page.setViewportSize(viewport);
    await page.goto(`/jobs/${fixtures.jobId}`);
    await page.getByRole('link', { name: 'Sign in as a job seeker to apply or save' }).click();
    await page.getByRole('link', { name: 'Create job seeker account' }).click();
    const name = `Flow Candidate ${randomUUID().slice(0, 8)}`;
    await page.getByLabel('Full name').fill(name);
    await page.getByLabel('Email', { exact: true }).fill(`flow-${randomUUID()}@example.com`);
    await page.getByLabel('Password', { exact: true }).fill('TestPassword123!');
    await page.getByRole('button', { name: 'Register', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/jobs/${fixtures.jobId}$`));
    const tokens = await page.evaluate(() => JSON.parse(localStorage.getItem('jobsdb-session')!));
    expect((await api(request, 'GET', '/job-seeker/profile', undefined, tokens)).fullName).toBe(name);
    await expect(page.getByRole('button', { name: 'Apply now', exact: true })).toBeEnabled();
  });

  test(`publication recovery and editing reuse the same job at ${viewport.width}`, async ({ page, request, fixtures }, testInfo) => {
    await page.setViewportSize(viewport); await session(page, fixtures.employer);
    await page.goto('/employer/post-job');
    const title = `Recoverable ${randomUUID().slice(0, 8)}`;
    await page.getByLabel('Job title', { exact: true }).fill(title);
    await page.getByLabel('Description', { exact: true }).fill('A recoverable draft for the complete job workflow.');
    await expect(page.getByLabel('Industry', { exact: true })).toHaveCount(0);
    let creates = 0, publications = 0;
    await page.route('**/api/jobs', async route => {
      if (route.request().method() === 'POST') { creates++; await new Promise(resolve => setTimeout(resolve, 300)); }
      await route.continue();
    });
    await page.route('**/api/jobs/*/status', async route => {
      if (++publications === 1) await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ success: false, data: null, message: 'Temporary publication failure' }) });
      else await route.continue();
    });
    await page.getByRole('button', { name: 'Publish job', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Publish job', exact: true })).toBeDisabled();
    await expect(page.locator('main [role="alert"]')).toContainText('Your job is saved');
    await expect(page).toHaveURL(/\/employer\/jobs\/[^/]+\/edit$/);
    const id = page.url().split('/').at(-2)!;
    await page.reload();
    await expect(page.getByLabel('Job title', { exact: true })).toHaveValue(title);
    await page.getByRole('button', { name: 'Publish job', exact: true }).click();
    await expect(page.locator('main [role="status"]')).toContainText('Job published');
    expect(creates).toBe(1);
    await page.getByLabel('Job title', { exact: true }).fill(title + ' edited');
    await page.getByRole('button', { name: 'Save changes', exact: true }).click();
    await expect(page.locator('main [role="status"]')).toContainText('Job saved');
    const saved = await api(request, 'GET', `/employer/jobs/${id}`, undefined, fixtures.employer.tokens);
    expect(saved.title).toBe(title + ' edited'); expect(saved.status).toBe('ACTIVE');
    await page.goto('/employer/manage-jobs');
    await page.getByRole('article').filter({ hasText: title + ' edited' }).getByRole('link', { name: 'Edit job' }).click();
    await expect(page.getByLabel('Job title', { exact: true })).toHaveValue(title + ' edited');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: testInfo.outputPath('job-editor.png'), fullPage: true });
  });

  test(`admin confirms job closure and public applications stop at ${viewport.width}`, async ({ page, request, fixtures }, testInfo) => {
    const job = await api(request, 'POST', '/jobs', { title: `Moderated ${randomUUID().slice(0, 8)}`, description: 'Listing for administrative closure.' }, fixtures.employer.tokens);
    await api(request, 'PATCH', `/jobs/${job.id}/status`, { status: 'ACTIVE' }, fixtures.employer.tokens);
    await page.setViewportSize(viewport); await session(page, fixtures.admin);
    await page.goto('/admin/jobs');
    const article = page.getByRole('article').filter({ hasText: job.title });
    await article.getByRole('button', { name: 'Close job', exact: true }).click();
    const dialog = page.getByRole('dialog'); await expect(dialog).toContainText(job.title);
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    expect((await api(request, 'GET', `/jobs/${job.id}`)).status).toBe('ACTIVE');
    await article.getByRole('button', { name: 'Close job', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Confirm close', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Job closed.' })).toBeVisible();
    await expect(article.getByRole('button', { name: 'Closed', exact: true })).toBeDisabled();
    expect((await request.get(`http://127.0.0.1:8085/api/jobs/${job.id}`)).status()).toBe(404);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: testInfo.outputPath('admin-jobs.png'), fullPage: true });
  });
}
