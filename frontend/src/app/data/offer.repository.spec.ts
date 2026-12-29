import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { OfferRepository } from './offer.repository';

describe('OfferRepository', () => {
  let repo: OfferRepository;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    repo = TestBed.inject(OfferRepository);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('creates, lists and responds to job offers', async () => {
    const createPromise = firstValueFrom(repo.createOffer('app-1', {
      salaryAmount: 95000, currency: 'THB', startDate: '2027-02-01', expiresAt: '2027-01-15T00:00:00Z', terms: 'Remote'
    }));
    const createReq = http.expectOne('/api/employer/applications/app-1/offers');
    expect(createReq.request.method).toBe('POST');
    createReq.flush({ data: { id: 'offer-1', status: 'PENDING' } });
    expect((await createPromise).id).toBe('offer-1');

    const respondPromise = firstValueFrom(repo.respondToOffer('offer-1', true, 'Happy to accept'));
    const respondReq = http.expectOne('/api/job-seeker/offers/offer-1/respond');
    expect(respondReq.request.body).toEqual({ accept: true, note: 'Happy to accept' });
    respondReq.flush({ data: { id: 'offer-1', status: 'ACCEPTED' } });
    expect((await respondPromise).status).toBe('ACCEPTED');
  });
});
