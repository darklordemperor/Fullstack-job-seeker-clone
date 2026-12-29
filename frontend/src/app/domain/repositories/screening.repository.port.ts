import type { Observable } from 'rxjs';
import { ScreeningAnswer, ScreeningQuestion } from '../screening.model';

export interface ScreeningRepositoryPort {
  publicQuestions(jobId: string): Observable<ScreeningQuestion[]>;
  saveQuestions(jobId: string, questions: ScreeningQuestion[]): Observable<ScreeningQuestion[]>;
  submitAnswers(applicationId: string, answers: Record<string, string>): Observable<ScreeningAnswer[]>;
  candidateAnswers(applicationId: string): Observable<ScreeningAnswer[]>;
  employerAnswers(applicationId: string): Observable<ScreeningAnswer[]>;
}
