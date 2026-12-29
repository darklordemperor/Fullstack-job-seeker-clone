import type { Observable } from 'rxjs';
import { EmploymentType, WorkMode } from '../job.model';

export interface JobTemplate {
  id: string;
  employerId: string;
  name: string;
  title: string;
  description: string;
  location: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  employmentType: EmploymentType | null;
  workMode: WorkMode | null;
  createdAt: string;
}

export interface CreateJobTemplatePayload {
  name: string;
  title: string;
  description: string;
  location?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string | null;
  employmentType?: EmploymentType | null;
  workMode?: WorkMode | null;
}

export interface JobTemplateRepositoryPort {
  listTemplates(): Observable<JobTemplate[]>;
  createTemplate(payload: CreateJobTemplatePayload): Observable<JobTemplate>;
  deleteTemplate(templateId: string): Observable<void>;
}
