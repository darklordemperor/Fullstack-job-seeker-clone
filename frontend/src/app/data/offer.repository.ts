import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CreateOfferInput, JobOffer } from '../domain/offer.model';
import { OfferRepositoryPort } from '../domain/repositories/offer.repository.port';
import { ApiResponse } from './dto/api-response';

@Injectable({ providedIn: 'root' })
export class OfferRepository implements OfferRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  createOffer(applicationId: string, input: CreateOfferInput): Observable<JobOffer> {
    return this.http.post<ApiResponse<JobOffer>>(`${this.api}/employer/applications/${applicationId}/offers`, input)
      .pipe(map(r => r.data));
  }

  listEmployerOffers(applicationId: string): Observable<JobOffer[]> {
    return this.http.get<ApiResponse<JobOffer[]>>(`${this.api}/employer/applications/${applicationId}/offers`)
      .pipe(map(r => r.data));
  }

  withdrawOffer(offerId: string): Observable<JobOffer> {
    return this.http.post<ApiResponse<JobOffer>>(`${this.api}/employer/offers/${offerId}/withdraw`, {})
      .pipe(map(r => r.data));
  }

  listCandidateOffers(applicationId: string): Observable<JobOffer[]> {
    return this.http.get<ApiResponse<JobOffer[]>>(`${this.api}/job-seeker/applications/${applicationId}/offers`)
      .pipe(map(r => r.data));
  }

  respondToOffer(offerId: string, accept: boolean, note?: string): Observable<JobOffer> {
    return this.http.post<ApiResponse<JobOffer>>(`${this.api}/job-seeker/offers/${offerId}/respond`, { accept, note: note ?? null })
      .pipe(map(r => r.data));
  }
}
