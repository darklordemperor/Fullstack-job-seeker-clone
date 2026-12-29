import type { Observable } from 'rxjs';
import { AdminAuditEntry, AdminSystemHealth } from '../admin-audit.model';
import { PagedResponse } from '../page.model';

export interface AdminAuditRepositoryPort {
  auditLogs(action?: string, page?: number, size?: number): Observable<PagedResponse<AdminAuditEntry>>;
  systemHealth(): Observable<AdminSystemHealth>;
}
