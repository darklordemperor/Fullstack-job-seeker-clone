import { EmploymentType, WorkMode, JobSort } from './job.model';
export type EmailFrequency='IMMEDIATE'|'DAILY'|'WEEKLY';
export interface SavedSearchInput {
  name: string; query: string; location: string;
  salaryMin: number | null; salaryMax: number | null; currency: string;
  employmentType?: EmploymentType|null;workMode?:WorkMode|null;sort?:JobSort;
  inAppEnabled?:boolean;emailEnabled?:boolean;emailFrequency?:EmailFrequency;
}
export interface SavedSearch extends SavedSearchInput { id: string; enabled: boolean; createdAt: string; version:number; }
