import type { Observable } from 'rxjs';
import { EmployerProfile } from '../employer.model';
import { Job } from '../job.model';
import { PagedResponse } from '../page.model';
import { JobApplication, ApplicationStatus } from '../application.model';
import { ApplicationDetail, EmployerStats } from '../hiring.model';

export interface EmployerRepositoryPort {
  profile(): Observable<EmployerProfile>;
  jobs(): Observable<Job[]>;
  job(id: string): Observable<Job>;
  updateJob(id: string, job: Partial<Job>): Observable<Job>;
  createJob(job: Partial<Job>): Observable<Job>;
  updateJobStatus(id: string, status: Job['status']): Observable<Job>;
  updateProfile(profile: EmployerProfile): Observable<EmployerProfile>;
  stats(): Observable<EmployerStats>;
  applicants(jobId: string, page?: number, status?: string): Observable<PagedResponse<JobApplication>>;
  applicant(id: string): Observable<ApplicationDetail>;
  moveApplicant(id: string, expectedStatus: ApplicationStatus, status: ApplicationStatus, reason: string): Observable<JobApplication>;
  bulkMoveApplicants?(jobId: string, items: { applicationId: string; expectedStatus: ApplicationStatus }[], status: ApplicationStatus, reason: string): Observable<{ updated: JobApplication[]; failed: { applicationId: string; reason: string }[] }>;
  exportApplicantsCsv?(jobId: string, status?: string): Observable<Blob>;
  cloneJob?(id: string): Observable<Job>;
  renewJob?(id: string, days?: number): Observable<Job>;
  expiringSoonJobIds?(days?: number): Observable<string[]>;
  jobExpiration?(id: string): Observable<{ jobId: string; expiresAt: string | null }>;
}
