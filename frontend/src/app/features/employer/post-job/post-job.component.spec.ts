import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { EMPLOYER_REPOSITORY } from '../../../core/di/repository.tokens';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { Job } from '../../../domain/job.model';
import { PostJobComponent } from './post-job.component';

describe('Job editor workflow', () => {
  const job: Job = { id: 'draft', employerId: 'owner', title: 'Engineer', description: 'Build software', status: 'DRAFT', createdAt: '' };
  function setup(id?: string) {
    const repo = { createJob: vi.fn((_: Partial<Job>) => of(job)), updateJob: vi.fn((_: string, __: Partial<Job>) => of(job)), updateJobStatus: vi.fn((_: string, __: string) => of({ ...job, status: 'ACTIVE' })), job: vi.fn((_: string) => of(job)) };
    TestBed.configureTestingModule({ providers: [provideRouter([]),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map(id ? [['id', id]] : []) } } },
      { provide: EMPLOYER_REPOSITORY, useValue: repo },
      { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
    ] });
    const fixture = TestBed.createComponent(PostJobComponent);
    fixture.componentInstance['title'].set(job.title);
    fixture.componentInstance['description'].set(job.description);
    return { component: fixture.componentInstance, repo };
  }
  it('ignores another submission while creation is pending', async () => {
    const { component, repo } = setup();
    const pending = new Subject<Job>(); repo.createJob.mockReturnValue(pending);
    const first = component['save']('DRAFT');
    const second = component['save']('DRAFT');
    expect(repo.createJob).toHaveBeenCalledTimes(1);
    pending.next(job); pending.complete(); await Promise.all([first, second]);
  });
  it('retries publication using the saved draft instead of creating another job', async () => {
    const { component, repo } = setup();
    repo.updateJobStatus.mockReturnValueOnce(throwError(() => new Error('Publish unavailable')));
    await component['save']('ACTIVE');
    await component['save']('ACTIVE');
    expect(repo.createJob).toHaveBeenCalledTimes(1);
    expect(repo.updateJobStatus).toHaveBeenCalledTimes(2);
    expect(repo.updateJobStatus).toHaveBeenLastCalledWith(job.id, 'ACTIVE');
  });
  it('loads an owned job and saves edits without creating or republishing it', async () => {
    const { component, repo } = setup('draft');
    repo.job.mockReturnValue(of({ ...job, salaryCurrency: 'USD', status: 'ACTIVE' }));
    await component['load']();
    component['title'].set('Updated title');
    await component['save']('DRAFT');
    expect(repo.updateJob).toHaveBeenCalledWith('draft', expect.objectContaining({ title: 'Updated title', salaryCurrency: 'USD' }));
    expect(repo.createJob).not.toHaveBeenCalled(); expect(repo.updateJobStatus).not.toHaveBeenCalled();
  });
  it('keeps the form blocked when the owned job cannot be loaded', async () => {
    const { component, repo } = setup('foreign');
    repo.job.mockReturnValue(throwError(() => new Error('Forbidden')));
    await component['load'](); await component['save']('DRAFT');
    expect(repo.createJob).not.toHaveBeenCalled(); expect(repo.updateJob).not.toHaveBeenCalled();
  });
  it('allows a corrected draft after creation fails and never sends Industry', async () => {
    const { component, repo } = setup();
    repo.createJob.mockReturnValueOnce(throwError(() => new Error('Unavailable')));
    await component['save']('DRAFT'); await component['save']('DRAFT');
    expect(repo.createJob).toHaveBeenCalledTimes(2);
    expect(repo.createJob.mock.calls[1][0]).not.toHaveProperty('industry');
  });
});
