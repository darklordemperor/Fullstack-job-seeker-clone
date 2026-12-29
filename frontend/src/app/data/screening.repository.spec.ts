import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ScreeningRepository } from './screening.repository';

describe('ScreeningRepository', () => {
  let repo: ScreeningRepository;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    repo = TestBed.inject(ScreeningRepository);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads public questions and submits screening answers', async () => {
    const qPromise = firstValueFrom(repo.publicQuestions('job-1'));
    http.expectOne('/api/jobs/job-1/screening-questions').flush({ data: [{ id: 'q-1', prompt: 'Eligible?', kind: 'YES_NO', options: ['YES', 'NO'], required: true }] });
    expect((await qPromise)).toHaveLength(1);

    const aPromise = firstValueFrom(repo.submitAnswers('app-1', { 'q-1': 'YES' }));
    const req = http.expectOne('/api/job-seeker/applications/app-1/screening-answers');
    expect(req.request.body).toEqual({ answers: { 'q-1': 'YES' } });
    req.flush({ data: [{ id: 'a-1', questionId: 'q-1', answer: 'YES', matchedKnockout: false }] });
    expect((await aPromise)[0].answer).toBe('YES');
  });
});
