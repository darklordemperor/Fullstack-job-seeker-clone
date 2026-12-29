import type { Observable } from 'rxjs';
import { JobApplication } from '../application.model';
import { AdminStats } from '../admin.model';
import { AdminJob } from '../admin.model';
import { PagedResponse } from '../page.model';
import { User } from '../user.model';

export interface PlatformOverview {
  activeJobs: number;
  closedJobs: number;
  overdueActiveJobs: number;
  pendingEmails: number;
  failedEmails: number;
  applicationsLast7Days: number;
  auditEventsLast7Days: number;
}

export interface RetentionSummary {
  deletedRefreshTokens: number;
  deletedAccountActions: number;
  deletedOutboxEmails: number;
}

export interface AdminRepositoryPort {
  jobsPage(page: number): Observable<PagedResponse<AdminJob>>;
  closeJob(id: string): Observable<void>;
  usersPage(page: number): Observable<PagedResponse<User>>;
  applicationsPage(page: number): Observable<PagedResponse<JobApplication>>;
  stats(): Observable<AdminStats>;
  metricsOverview?(): Observable<PlatformOverview>;
  expireOverdueJobs?(): Observable<{ closedCount: number }>;
  recoverStuckEmails?(): Observable<{ requeuedCount: number }>;
  sendTestEmail?(): Observable<{ outboxId: string }>;
  runRetentionCleanup?(): Observable<RetentionSummary>;
  users(): Observable<User[]>;
  applications(): Observable<JobApplication[]>;
  banUser(id: string, reason: string): Observable<void>;
  unbanUser(id: string): Observable<void>;
  deleteApplication(id: string, reason: string): Observable<void>;
}
