import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { SavedJobNoteRepository } from './saved-job-note.repository';

describe('SavedJobNoteRepository', () => {
  it('lists, saves, and deletes saved job notes', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const repo = TestBed.inject(SavedJobNoteRepository);
    const http = TestBed.inject(HttpTestingController);

    const listP = firstValueFrom(repo.listNotes());
    http.expectOne('/api/job-seeker/saved-jobs/notes').flush({ success: true, data: [], message: 'ok' });
    expect(await listP).toEqual([]);

    const saveP = firstValueFrom(repo.saveNote('job-1', 'HIGH', 'Top choice'));
    const putReq = http.expectOne('/api/job-seeker/saved-jobs/job-1/note');
    expect(putReq.request.method).toBe('PUT');
    putReq.flush({ success: true, data: { jobId: 'job-1', priority: 'HIGH', note: 'Top choice', updatedAt: '2026-12-29T00:00:00Z' }, message: 'ok' });
    expect((await saveP).priority).toBe('HIGH');

    const delP = firstValueFrom(repo.deleteNote('job-1'));
    const delReq = http.expectOne('/api/job-seeker/saved-jobs/job-1/note');
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush({ success: true, data: null, message: 'ok' });
    await delP;
    http.verify();
  });
});
