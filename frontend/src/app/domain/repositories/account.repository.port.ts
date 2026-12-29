import type { Observable } from 'rxjs';
import type { AccountStatus } from '../account.model';

export interface AccountRepositoryPort {
  status(): Observable<AccountStatus>;
  resend(): Observable<{ queued: boolean }>;
  verify(token: string): Observable<void>;
  requestReset(email: string): Observable<void>;
  reset(token: string, password: string): Observable<void>;
  change(currentPassword: string, password: string): Observable<void>;
  revokeAllSessions?(): Observable<void>;
  exportMyData?(): Observable<Blob>;
}
