import { AdminRepositoryPort, PlatformOverview, RetentionSummary } from '../domain/repositories/admin.repository.port';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { JobApplication } from '../domain/application.model';
import { AdminStats } from '../domain/admin.model';
import { AdminJob } from '../domain/admin.model';
import { ApiResponse } from './dto/api-response';
import { PagedResponse } from '../domain/page.model';
import { User } from '../domain/user.model';
import { sampleApplications, sampleStats, sampleUsers } from './sample-data';

@Injectable({ providedIn: 'root' })
export class AdminRepository implements AdminRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  jobsPage(page: number): Observable<PagedResponse<AdminJob>> {
    return this.http.get<ApiResponse<PagedResponse<AdminJob>>>(`${this.apiUrl}/admin/jobs/page`, { params: { page, size: 8 } }).pipe(map(response => response.data));
  }

  closeJob(id: string): Observable<void> {
    return this.http.patch<ApiResponse<void>>(`${this.apiUrl}/admin/jobs/${id}/close`, {}).pipe(map(() => undefined));
  }

  usersPage(page: number): Observable<PagedResponse<User>> {
    return this.http.get<ApiResponse<PagedResponse<User>>>(`${this.apiUrl}/admin/users/page`, { params: { page, size: 8 } }).pipe(map(response => response.data));
  }

  applicationsPage(page: number): Observable<PagedResponse<JobApplication>> {
    return this.http.get<ApiResponse<PagedResponse<JobApplication>>>(`${this.apiUrl}/admin/applications/page`, { params: { page, size: 8 } }).pipe(map(response => response.data));
  }

  stats(): Observable<AdminStats> {
    if (environment.demoMode) return of(sampleStats);
    return this.http.get<ApiResponse<AdminStats>>(`${this.apiUrl}/admin/stats`).pipe(
      map((response) => response.data),
    );
  }

  metricsOverview(): Observable<PlatformOverview> {
    return this.http.get<ApiResponse<PlatformOverview>>(`${this.apiUrl}/admin/metrics/overview`).pipe(
      map((response) => response.data),
    );
  }

  expireOverdueJobs(): Observable<{ closedCount: number }> {
    return this.http.post<ApiResponse<{ closedCount: number }>>(`${this.apiUrl}/admin/jobs/expire-overdue`, {}).pipe(
      map((response) => response.data),
    );
  }

  recoverStuckEmails(): Observable<{ requeuedCount: number }> {
    return this.http.post<ApiResponse<{ requeuedCount: number }>>(`${this.apiUrl}/admin/metrics/recover-stuck-emails`, {}).pipe(
      map((response) => response.data),
    );
  }

  sendTestEmail(): Observable<{ outboxId: string }> {
    return this.http.post<ApiResponse<{ outboxId: string }>>(`${this.apiUrl}/admin/metrics/test-email`, {}).pipe(
      map((response) => response.data),
    );
  }

  runRetentionCleanup(): Observable<RetentionSummary> {
    return this.http.post<ApiResponse<RetentionSummary>>(`${this.apiUrl}/admin/metrics/retention-cleanup`, {}).pipe(
      map((response) => response.data),
    );
  }

  users(): Observable<User[]> {
    if (environment.demoMode) return of(sampleUsers);
    return this.http.get<ApiResponse<User[]>>(`${this.apiUrl}/admin/users`).pipe(
      map((response) => response.data),
    );
  }

  applications(): Observable<JobApplication[]> {
    if (environment.demoMode) return of(sampleApplications);
    return this.http.get<ApiResponse<JobApplication[]>>(`${this.apiUrl}/admin/applications`).pipe(
      map((response) => response.data),
    );
  }

  banUser(id: string, reason: string): Observable<void> {
    return this.http.post<ApiResponse<void>>(`${this.apiUrl}/admin/users/${id}/ban`, { reason }).pipe(
      map(() => undefined),
    );
  }

  unbanUser(id: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/admin/users/${id}/ban`).pipe(
      map(() => undefined),
    );
  }

  deleteApplication(id: string, reason: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/admin/applications/${id}`, { body: { reason } }).pipe(
      map(() => undefined),
    );
  }
}
