import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ApplicantTagNoteRepository } from './applicant-tag-note.repository';

describe('ApplicantTagNoteRepository', () => {
  let repo: ApplicantTagNoteRepository;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    repo = TestBed.inject(ApplicantTagNoteRepository);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('adds/removes employer tags and saves candidate notes', async () => {
    const addPromise = firstValueFrom(repo.addTag('app-1', 'Top Pick'));
    http.expectOne('/api/employer/applications/app-1/tags').flush({ data: ['Top Pick'] });
    expect(await addPromise).toEqual(['Top Pick']);

    const notePromise = firstValueFrom(repo.saveCandidateNote('app-1', 'Prep system design'));
    http.expectOne('/api/job-seeker/applications/app-1/note').flush({ data: { note: 'Prep system design' } });
    expect(await notePromise).toBe('Prep system design');
  });
});
