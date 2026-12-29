import type { Observable } from 'rxjs';
import { PagedResponse } from '../page.model';
import { Job, JobFilter } from '../job.model';

export interface SalaryInsights {
  currency: string;
  sampleSize: number;
  marketMin: number | null;
  marketAverage: number | null;
  marketMax: number | null;
  locationScope: string;
}

export interface SimilarJobSummary {
  id: string;
  title: string;
  companyName: string;
  location: string | null;
  employmentType: string | null;
  workMode: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
}

export interface JobRepositoryPort {
  fetch(filters: JobFilter): Observable<PagedResponse<Job>>;
  findById(id: string): Observable<Job>;
  salaryInsights?(id: string): Observable<SalaryInsights>;
  similarJobs?(id: string, limit?: number): Observable<SimilarJobSummary[]>;
}
