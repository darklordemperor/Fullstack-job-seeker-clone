import { Observable } from 'rxjs';

export type JobReportReason = 'SPAM' | 'SCAM' | 'INACCURATE' | 'OFFENSIVE' | 'OTHER';
export type JobReportStatus = 'OPEN' | 'RESOLVED_CLOSED' | 'DISMISSED';

export interface JobReportView {
  id: string;
  jobId: string;
  jobTitle: string;
  jobStatus: string;
  reporterId: string;
  reporterEmail: string;
  reason: JobReportReason;
  details: string | null;
  status: JobReportStatus;
  resolutionNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface JobReportRepositoryPort {
  submitReport(jobId: string, reason: JobReportReason, details: string): Observable<JobReportView>;
  listReports(status?: JobReportStatus | 'ALL'): Observable<JobReportView[]>;
  resolveReport(reportId: string, action: 'CLOSE_JOB' | 'DISMISS', resolutionNote?: string): Observable<JobReportView>;
}
