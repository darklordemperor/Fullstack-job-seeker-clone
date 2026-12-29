import { loginDestination } from './login-destination';

describe('Post-login destination', () => {
  it.each(['/companies', '/companies/abc', '/jobs/abc', '/jobs?q=Java&page=2', '/notifications', '/job-seeker/resumes'])('returns a safe job-seeker destination %s', url => {
    expect(loginDestination('ROLE_JOB_SEEKER', url)).toBe(url);
  });
  it.each(['https://example.com', '//example.com', '/%2fexample.com', '/jobs\\example', '/admin/jobs', '/auth/login', '/jobs/%zz'])('rejects unsafe or wrong-role destination %s', url => {
    expect(loginDestination('ROLE_JOB_SEEKER', url)).toBe('/jobs');
  });
  it('allows role-specific pages and retains the normal fallback', () => {
    expect(loginDestination('ROLE_ADMIN', '/admin/jobs')).toBe('/admin/jobs');
    expect(loginDestination('ROLE_EMPLOYER', '/employer/jobs/id/edit')).toBe('/employer/jobs/id/edit');
    expect(loginDestination('ROLE_EMPLOYER', null)).toBe('/employer/dashboard');
  });
});
