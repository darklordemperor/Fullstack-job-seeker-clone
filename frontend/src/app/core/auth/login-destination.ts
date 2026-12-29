import { UserRole } from '../../domain/user.model';

export function loginDestination(role: UserRole, requested: string | null): string {
  const fallback = role === 'ROLE_ADMIN' ? '/admin/dashboard' : role === 'ROLE_EMPLOYER' ? '/employer/dashboard' : '/jobs';
  if (!requested) return fallback;
  try {
    const decoded = decodeURIComponent(requested);
    if (!decoded.startsWith('/') || decoded.startsWith('//') || /[\\\u0000-\u0020]/.test(decoded)) return fallback;
    const path = decoded.split(/[?#]/)[0];
    const group = role === 'ROLE_ADMIN' ? '/admin' : role === 'ROLE_EMPLOYER' ? '/employer' : '/job-seeker';
    if (path === '/' || path === '/account/security' || path === '/notifications' || path === '/companies' || path.startsWith('/companies/') || path === '/jobs' || path.startsWith('/jobs/') || path === group || path.startsWith(group + '/')) return requested;
  } catch { /* Invalid percent encoding cannot be a navigation target. */ }
  return fallback;
}
