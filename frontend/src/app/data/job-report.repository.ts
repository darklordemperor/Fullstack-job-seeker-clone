import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  JobReportReason,
  JobReportRepositoryPort,
  JobReportStatus,
  JobReportView,
} from '../domain/repositories/job-report.repository.port';
import { ApiResponse } from './dto/api-response';

@Injectable({ providedIn: 'root' })
export class JobReportRepository implements JobReportRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  submitReport(jobId: string, reason: JobReportReason, details: string): Observable<JobReportView> {
    return this.http
      .post<ApiResponse<JobReportView>>(`${this.baseUrl}/jobs/${jobId}/reports`, { reason, details })
      .pipe(map((response) => response.data));
  }

  listReports(status: JobReportStatus | 'ALL' = 'OPEN'): Observable<JobReportView[]> {
    const params = new HttpParams().set('status', status);
    return this.http
      .get<ApiResponse<JobReportView[]>>(`${this.baseUrl}/admin/reports`, { params })
      .pipe(map((response) => response.data));
  }

  resolveReport(
    reportId: string,
    action: 'CLOSE_JOB' | 'DISMISS',
    resolutionNote = '',
  ): Observable<JobReportView> {
    return this.http
      .patch<ApiResponse<JobReportView>>(`${this.baseUrl}/admin/reports/${reportId}`, {
        action,
        resolutionNote,
      })
      .pipe(map((response) => response.data));
  }
}
