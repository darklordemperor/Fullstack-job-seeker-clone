import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import { CandidateDiscoveryRepositoryPort } from '../domain/repositories/candidate-discovery.repository.port';
import { CandidateFilters, DiscoveredCandidate } from '../domain/candidate-discovery.model';
import { PagedResponse } from '../domain/page.model';
import { ApiResponse } from './dto/api-response';
import { environment } from '../../environments/environment';

@Injectable({providedIn:'root'})
export class CandidateDiscoveryRepository implements CandidateDiscoveryRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/employer/candidates';
  search(filters: CandidateFilters, page: number) {
    return this.http.get<ApiResponse<PagedResponse<DiscoveredCandidate>>>(this.url, {params:{q:filters.q,location:filters.location,skill:filters.skill,page,size:12}}).pipe(map(value=>value.data));
  }
  find(id: string) {
    return this.http.get<ApiResponse<DiscoveredCandidate>>(this.url+'/'+encodeURIComponent(id)).pipe(map(value=>value.data));
  }
}
