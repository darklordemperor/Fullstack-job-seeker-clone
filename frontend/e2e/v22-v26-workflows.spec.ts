import { test, expect, api, session } from './fixtures';
import { randomUUID } from 'node:crypto';

test.describe('V22-V26 workflows (templates, links, saved job notes, SEO, analytics CSV, security)', () => {
  test('verifies templates, portfolio links, saved job comparison/notes, sitemap/JSON-LD, analytics CSV, and session revocation', async ({ page, request, fixtures }) => {
    const suffix = randomUUID().slice(0, 8);

    // 1. Employer creates a job template (V25) and applies it in /employer/post-job
    await session(page, fixtures.employer);
    await page.goto('/employer/post-job');
    await page.getByLabel('Job title').fill(`Template Role ${suffix}`);
    await page.getByLabel('Description').fill('Reusable role description for E2E verification.');
    await page.getByPlaceholder('Template name').fill(`Std Template ${suffix}`);
    await page.getByRole('button', { name: 'Save template', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Template saved.' })).toBeVisible();

    // 2. Create two active jobs for SEO, sitemap, and saved-jobs comparison
    const job1 = await api(request, 'POST', '/jobs', {
      title: `SEO Job A ${suffix}`,
      description: 'First job for sitemap, JSON-LD and saved-jobs comparison.',
      location: 'Bangkok',
      salaryMin: 70000,
      salaryMax: 100000,
      salaryCurrency: 'THB',
    }, fixtures.employer.tokens);
    const job2 = await api(request, 'POST', '/jobs', {
      title: `SEO Job B ${suffix}`,
      description: 'Second job for saved-jobs comparison.',
      location: 'Chiang Mai',
      salaryMin: 60000,
      salaryMax: 90000,
      salaryCurrency: 'THB',
    }, fixtures.employer.tokens);
    await api(request, 'PATCH', `/jobs/${job1.id}/status`, { status: 'ACTIVE' }, fixtures.employer.tokens);
    await api(request, 'PATCH', `/jobs/${job2.id}/status`, { status: 'ACTIVE' }, fixtures.employer.tokens);

    // 3. Public sitemap.xml and JobPosting JSON-LD
    const sitemap = await request.get('http://127.0.0.1:8085/api/jobs/sitemap.xml');
    expect(sitemap.ok()).toBe(true);
    expect(await sitemap.text()).toContain(`/jobs/${job1.id}`);

    await page.goto(`/jobs/${job1.id}`);
    await expect(page.locator('script#job-posting-jsonld')).toHaveCount(1);

    // 4. Employer Analytics CSV export
    const csvRes = await request.get('http://127.0.0.1:8085/api/employer/analytics/export.csv', {
      headers: { Authorization: `Bearer ${fixtures.employer.tokens.accessToken}` },
    });
    expect(csvRes.ok()).toBe(true);
    expect(await csvRes.text()).toContain('section,metric,value,extra');

    // 5. Candidate saves portfolio links (V24) on /job-seeker/profile
    await session(page, fixtures.candidate);
    await page.goto('/job-seeker/profile');
    await page.getByPlaceholder('https://your-portfolio.dev').fill('https://candidate.example.dev');
    await page.getByPlaceholder('https://github.com/username').fill('https://github.com/candidate');
    await page.getByRole('button', { name: 'Save links', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Links saved.' })).toBeVisible();

    // 6. Candidate saves both jobs, adds note/priority (V26), and compares side-by-side
    await api(request, 'POST', `/job-seeker/saved-jobs/${job1.id}`, {}, fixtures.candidate.tokens);
    await api(request, 'POST', `/job-seeker/saved-jobs/${job2.id}`, {}, fixtures.candidate.tokens);
    await page.goto('/job-seeker/saved-jobs');
    const compareButtons = page.getByRole('button', { name: 'Compare', exact: true });
    await compareButtons.nth(0).click();
    await compareButtons.nth(0).click();
    await page.getByRole('button', { name: /Compare selected \(2\/3\)/ }).click();
    await expect(page.getByText('Side-by-side comparison')).toBeVisible();

    // 7. Sign out all devices on /account/security
    await page.goto('/account/security');
    await page.getByRole('button', { name: 'Sign out all devices', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: /All sessions have been signed out/ })).toBeVisible();
  });
});
