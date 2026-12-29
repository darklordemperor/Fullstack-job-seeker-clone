import type { Observable } from 'rxjs';
import { CandidateLinks } from '../profile-completeness.rules';

export interface CandidateLinksRepositoryPort {
  getLinks(): Observable<CandidateLinks>;
  saveLinks(links: { portfolioUrl: string | null; githubUrl: string | null; linkedinUrl: string | null }): Observable<CandidateLinks>;
  getForEmployerApplication?(applicationId: string): Observable<CandidateLinks>;
}
