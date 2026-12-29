import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApplicantTagNoteRepositoryPort } from '../domain/repositories/applicant-tag-note.repository.port';
import { ApiResponse } from './dto/api-response';

@Injectable({ providedIn: 'root' })
export class ApplicantTagNoteRepository implements ApplicantTagNoteRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  listTags(applicationId: string): Observable<string[]> {
    return this.http.get<ApiResponse<string[]>>(`${this.api}/employer/applications/${applicationId}/tags`).pipe(map(r => r.data));
  }

  listJobTags(jobId: string): Observable<Record<string, string[]>> {
    return this.http.get<ApiResponse<Record<string, string[]>>>(`${this.api}/employer/jobs/${encodeURIComponent(jobId)}/tags`).pipe(map(r => r.data));
  }

  addTag(applicationId: string, tag: string): Observable<string[]> {
    return this.http.post<ApiResponse<string[]>>(`${this.api}/employer/applications/${applicationId}/tags`, { tag }).pipe(map(r => r.data));
  }

  removeTag(applicationId: string, tag: string): Observable<string[]> {
    return this.http.delete<ApiResponse<string[]>>(`${this.api}/employer/applications/${applicationId}/tags/${encodeURIComponent(tag)}`).pipe(map(r => r.data));
  }

  getCandidateNote(applicationId: string): Observable<string> {
    return this.http.get<ApiResponse<{ note: string }>>(`${this.api}/job-seeker/applications/${applicationId}/note`).pipe(map(r => r.data.note));
  }

  saveCandidateNote(applicationId: string, note: string): Observable<string> {
    return this.http.put<ApiResponse<{ note: string }>>(`${this.api}/job-seeker/applications/${applicationId}/note`, { note }).pipe(map(r => r.data.note));
  }
}
