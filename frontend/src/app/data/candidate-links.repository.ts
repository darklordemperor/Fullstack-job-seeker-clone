import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CandidateLinks } from '../domain/profile-completeness.rules';
import { CandidateLinksRepositoryPort } from '../domain/repositories/candidate-links.repository.port';
import { ApiResponse } from './dto/api-response';

@Injectable({ providedIn: 'root' })
export class CandidateLinksRepository implements CandidateLinksRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/job-seeker/links`;

  getLinks(): Observable<CandidateLinks> {
    return this.http.get<ApiResponse<CandidateLinks>>(this.api).pipe(map(r => r.data));
  }

  saveLinks(links: { portfolioUrl: string | null; githubUrl: string | null; linkedinUrl: string | null }): Observable<CandidateLinks> {
    return this.http.put<ApiResponse<CandidateLinks>>(this.api, links).pipe(map(r => r.data));
  }

  getForEmployerApplication(applicationId: string): Observable<CandidateLinks> {
    return this.http.get<ApiResponse<CandidateLinks>>(`${environment.apiUrl}/employer/applications/${encodeURIComponent(applicationId)}/candidate-links`).pipe(map(r => r.data));
  }
}
