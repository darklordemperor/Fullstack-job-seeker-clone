import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { ADMIN_REPOSITORY } from '../../../core/di/repository.tokens';
import { AdminJobsStore } from './jobs.store';
import { AdminJob } from '../../../domain/admin.model';

describe('Job moderation workflow', () => {
  const job: AdminJob = { id: 'job', title: 'Engineer', companyName: 'Company', location: 'Bangkok', status: 'ACTIVE', createdAt: '' };
  function setup() {
    const repo = { jobsPage: vi.fn((page: number) => of({ content: [job], totalPages: 2, totalElements: 9, page })), closeJob: vi.fn(() => of(undefined)) };
    TestBed.configureTestingModule({ providers: [AdminJobsStore, { provide: ADMIN_REPOSITORY, useValue: repo }] });
    return { store: TestBed.inject(AdminJobsStore), repo };
  }
  it('loads the requested page, confirms closure, then refreshes that page', async () => {
    const { store, repo } = setup(); await store.load(1); store.select(job); await store.close();
    expect(repo.closeJob).toHaveBeenCalledWith('job'); expect(repo.jobsPage).toHaveBeenLastCalledWith(1);
    expect(store.selected()).toBeNull(); expect(store.notice()).toContain('Job closed');
  });
  it('retains the selected job on failure and prevents concurrent confirmations', async () => {
    const { store, repo } = setup(); const pending = new Subject<undefined>(); repo.closeJob.mockReturnValue(pending);
    store.select(job); const first = store.close(); await store.close(); store.select(null);
    expect(repo.closeJob).toHaveBeenCalledTimes(1); expect(store.selected()).toEqual(job);
    pending.error(new Error('Forbidden')); await first;
    expect(store.actionError()).toContain('Unable to close'); expect(store.selected()).toEqual(job);
  });
  it('shows failed loads without fabricated rows', async () => {
    const { store, repo } = setup(); repo.jobsPage.mockReturnValue(throwError(() => new Error('Offline')));
    await store.load(); expect(store.error()).toContain('Unable to load'); expect(store.items()).toEqual([]);
  });
});
