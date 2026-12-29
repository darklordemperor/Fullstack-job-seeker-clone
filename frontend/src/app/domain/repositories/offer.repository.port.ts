import type { Observable } from 'rxjs';
import { CreateOfferInput, JobOffer } from '../offer.model';

export interface OfferRepositoryPort {
  createOffer(applicationId: string, input: CreateOfferInput): Observable<JobOffer>;
  listEmployerOffers(applicationId: string): Observable<JobOffer[]>;
  withdrawOffer(offerId: string): Observable<JobOffer>;
  listCandidateOffers(applicationId: string): Observable<JobOffer[]>;
  respondToOffer(offerId: string, accept: boolean, note?: string): Observable<JobOffer>;
}
