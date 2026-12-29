import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ScreeningAnswer, ScreeningQuestion } from '../domain/screening.model';
import { ScreeningRepositoryPort } from '../domain/repositories/screening.repository.port';
import { ApiResponse } from './dto/api-response';

@Injectable({ providedIn: 'root' })
export class ScreeningRepository implements ScreeningRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  publicQuestions(jobId: string): Observable<ScreeningQuestion[]> {
    return this.http.get<ApiResponse<ScreeningQuestion[]>>(`${this.api}/jobs/${jobId}/screening-questions`)
      .pipe(map(r => r.data));
  }

  saveQuestions(jobId: string, questions: ScreeningQuestion[]): Observable<ScreeningQuestion[]> {
    return this.http.put<ApiResponse<ScreeningQuestion[]>>(`${this.api}/employer/jobs/${jobId}/screening-questions`, { questions })
      .pipe(map(r => r.data));
  }

  submitAnswers(applicationId: string, answers: Record<string, string>): Observable<ScreeningAnswer[]> {
    return this.http.post<ApiResponse<ScreeningAnswer[]>>(`${this.api}/job-seeker/applications/${applicationId}/screening-answers`, { answers })
      .pipe(map(r => r.data));
  }

  candidateAnswers(applicationId: string): Observable<ScreeningAnswer[]> {
    return this.http.get<ApiResponse<ScreeningAnswer[]>>(`${this.api}/job-seeker/applications/${applicationId}/screening-answers`)
      .pipe(map(r => r.data));
  }

  employerAnswers(applicationId: string): Observable<ScreeningAnswer[]> {
    return this.http.get<ApiResponse<ScreeningAnswer[]>>(`${this.api}/employer/applications/${applicationId}/screening-answers`)
      .pipe(map(r => r.data));
  }
}
