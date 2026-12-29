import { test, expect, APIRequestContext } from '@playwright/test';
import { randomUUID } from 'node:crypto';

// This suite requires EMAIL_DELIVERY_ENABLED=true and the isolated local Mailpit sink.
// SMTP and database targets are supplied to the existing Playwright server launcher.
const backend = 'http://127.0.0.1:8085/api';
const mailbox = 'http://127.0.0.1:8125';
const original = 'OriginalPassword123!';

async function register(request: APIRequestContext) {
  const email = `account-browser-${randomUUID()}@example.com`;
  const response = await request.post(`${backend}/auth/register/job-seeker`, {
    data: { email, password: original, displayName: 'Account Browser' },
  });
  expect(response.status()).toBe(200);
  return { email, tokens: (await response.json()).data };
}

async function emailLink(request: APIRequestContext, email: string, subject: string): Promise<string> {
  let id = '';
  await expect.poll(async () => {
    const response = await request.get(`${mailbox}/api/v1/search`, { params: { query: `to:${email}` } });
    expect(response.ok()).toBeTruthy();
    const messages = (await response.json()).messages as { ID: string; Subject: string }[];
    id = messages.find(message => message.Subject === subject)?.ID ?? '';
    return !!id;
  }, { timeout: 30_000, message: 'Expected account email in the local SMTP sink' }).toBe(true);
  const response = await request.get(`${mailbox}/api/v1/message/${id}`);
  const body = (await response.json()).Text as string;
  const link = body.match(/http:\/\/127\.0\.0\.1:4207\/auth\/[a-z-]+#token=[A-Za-z0-9_-]{43}/)?.[0];
  expect(!!link, 'Expected a purpose-bound account link').toBe(true);
  return link!;
}

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test.describe(`account security at ${viewport.width}px`, () => {
    test.use({ viewport });

    test('registration sends real SMTP verification and the browser consumes it only once', async ({ page, request }) => {
      const account = await register(request);
      const link = await emailLink(request, account.email, 'Verify your JobsDB email');
      await page.addInitScript(tokens => localStorage.setItem('jobsdb-session', JSON.stringify(tokens)), account.tokens);
      await page.goto('/account/security');
      await expect(page.getByText('Not verified yet', { exact: true })).toBeVisible();
      await expect(page.getByText('Delivery status: Sent', { exact: true })).toBeVisible();
      await page.goto(link);
      // Opening the link alone must not consume it (mail scanners can follow links).
      const before = await request.get(`${backend}/account/security`, { headers: { Authorization: `Bearer ${account.tokens.accessToken}` } });
      expect((await before.json()).data.verified).toBe(false);
      await page.getByRole('button', { name: 'Verify email', exact: true }).click();
      await expect(page.getByRole('status').filter({ hasText: 'Email verified.' })).toBeVisible();
      await page.goto('/account/security');
      await expect(page.getByText('Verified', { exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Send verification email' })).toHaveCount(0);
      await page.goto(link);
      await page.getByRole('button', { name: 'Verify email', exact: true }).click();
      await expect(page.getByRole('alert')).toContainText('Invalid or expired');
      await expect(page.getByRole('link', { name: 'Request a new link' })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });

    test('recovery email resets password, revokes sessions and permits authenticated change', async ({ page, request }) => {
      const account = await register(request);
      await page.goto('/auth/forgot-password');
      await page.getByLabel('Sign-in email').fill(account.email);
      await page.getByRole('button', { name: 'Send recovery email' }).click();
      await expect(page.getByRole('status').filter({ hasText: 'If this account is eligible' })).toBeVisible();
      const link = await emailLink(request, account.email, 'Reset your JobsDB password');
      await page.goto(link);
      await page.getByLabel('New password', { exact: true }).fill('ก'.repeat(25));
      await page.getByLabel('Confirm new password', { exact: true }).fill('ก'.repeat(25));
      await page.getByRole('button', { name: 'Save new password' }).click();
      await expect(page.getByRole('alert')).toContainText('72 UTF-8 bytes');
      await page.getByLabel('New password', { exact: true }).fill('ReplacementPassword123!');
      await page.getByLabel('Confirm new password', { exact: true }).fill('ReplacementPassword123!');
      await page.getByRole('button', { name: 'Save new password' }).click();
      await expect(page.getByRole('status').filter({ hasText: 'Password reset.' })).toBeVisible();
      const revoked = await request.get(`${backend}/account/security`, { headers: { Authorization: `Bearer ${account.tokens.accessToken}` } });
      expect(revoked.status()).toBe(401);
      const refresh = await request.post(`${backend}/auth/refresh-token`, { data: { refreshToken: account.tokens.refreshToken } });
      expect(refresh.status()).toBe(401);
      await page.getByRole('link', { name: 'Sign in', exact: true }).last().click();
      await page.getByLabel('Email', { exact: true }).fill(account.email);
      await page.getByLabel('Password', { exact: true }).fill('ReplacementPassword123!');
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      await expect(page).toHaveURL(/\/jobs$/);
      await page.goto('/account/security');
      await page.getByLabel('Current password').fill('ReplacementPassword123!');
      await page.getByLabel('New password', { exact: true }).fill('FinalPassword123!');
      await page.getByLabel('Confirm new password', { exact: true }).fill('FinalPassword123!');
      await page.getByRole('button', { name: 'Save new password' }).click();
      await expect(page.getByRole('status').filter({ hasText: 'All previous sessions' })).toBeVisible();
      expect(await page.evaluate(() => localStorage.getItem('jobsdb-session'))).toBeNull();
      const oldLogin = await request.post(`${backend}/auth/login`, { data: { email: account.email, password: 'ReplacementPassword123!' } });
      expect(oldLogin.status()).toBe(401);
      const newLogin = await request.post(`${backend}/auth/login`, { data: { email: account.email, password: 'FinalPassword123!' } });
      expect(newLogin.status()).toBe(200);
    });
  });
}
