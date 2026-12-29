import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CreateJobTemplatePayload, JobTemplate, JobTemplateRepositoryPort } from '../domain/repositories/job-template.repository.port';
import { ApiResponse } from './dto/api-response';

@Injectable({ providedIn: 'root' })
export class JobTemplateRepository implements JobTemplateRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/employer/job-templates`;

  listTemplates(): Observable<JobTemplate[]> {
    return this.http.get<ApiResponse<JobTemplate[]>>(this.api).pipe(map(r => r.data));
  }

  createTemplate(payload: CreateJobTemplatePayload): Observable<JobTemplate> {
    return this.http.post<ApiResponse<JobTemplate>>(this.api, payload).pipe(map(r => r.data));
  }

  deleteTemplate(templateId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.api}/${templateId}`).pipe(map(() => undefined));
  }
}
