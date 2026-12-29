import { Observable } from 'rxjs';
import { CandidateFilters, DiscoveredCandidate } from '../candidate-discovery.model';
import { PagedResponse } from '../page.model';

export interface CandidateDiscoveryRepositoryPort {
  search(filters: CandidateFilters, page: number): Observable<PagedResponse<DiscoveredCandidate>>;
  find(id: string): Observable<DiscoveredCandidate>;
}
