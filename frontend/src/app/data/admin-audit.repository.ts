import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AdminAuditEntry, AdminSystemHealth } from '../domain/admin-audit.model';
import { PagedResponse } from '../domain/page.model';
import { AdminAuditRepositoryPort } from '../domain/repositories/admin-audit.repository.port';
import { ApiResponse } from './dto/api-response';

@Injectable({ providedIn: 'root' })
export class AdminAuditRepository implements AdminAuditRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/admin`;

  auditLogs(action = '', page = 0, size = 20): Observable<PagedResponse<AdminAuditEntry>> {
    return this.http.get<ApiResponse<PagedResponse<AdminAuditEntry>>>(`${this.api}/audit-logs`, {
      params: { page, size, ...(action ? { action } : {}) },
    }).pipe(map(r => r.data));
  }

  systemHealth(): Observable<AdminSystemHealth> {
    return this.http.get<ApiResponse<AdminSystemHealth>>(`${this.api}/system-health`).pipe(map(r => r.data));
  }
}
