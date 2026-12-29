import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import type { AccountRepositoryPort } from '../domain/repositories/account.repository.port';
import type { AccountStatus } from '../domain/account.model';
import type { ApiResponse } from './dto/api-response';

@Injectable({ providedIn: 'root' })
export class AccountRepository implements AccountRepositoryPort {
  private readonly http = inject(HttpClient);
  status() { return this.http.get<ApiResponse<AccountStatus>>('/api/account/security').pipe(map(r => r.data)); }
  resend() { return this.http.post<ApiResponse<{ queued: boolean }>>('/api/account/verification', {}).pipe(map(r => r.data)); }
  verify(token: string) { return this.http.post<ApiResponse<void>>('/api/auth/verify-email', { token }).pipe(map(() => undefined)); }
  requestReset(email: string) { return this.http.post<ApiResponse<void>>('/api/auth/password/request', { email }).pipe(map(() => undefined)); }
  reset(token: string, password: string) { return this.http.post<ApiResponse<void>>('/api/auth/password/reset', { token, password }).pipe(map(() => undefined)); }
  change(currentPassword: string, password: string) { return this.http.post<ApiResponse<void>>('/api/account/password', { currentPassword, password }).pipe(map(() => undefined)); }
  revokeAllSessions() { return this.http.post<ApiResponse<void>>('/api/account/sessions/revoke-all', {}).pipe(map(() => undefined)); }
  exportMyData() { return this.http.get('/api/job-seeker/data-export', { responseType: 'blob' }); }
}
