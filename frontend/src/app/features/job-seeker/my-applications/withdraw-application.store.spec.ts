import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { JOB_SEEKER_REPOSITORY } from '../../../core/di/repository.tokens';
import { JobApplication } from '../../../domain/application.model';
import { canWithdrawApplication, nextApplicationStatuses } from '../../../domain/application-transitions';
import { WithdrawApplicationStore } from './withdraw-application.store';

describe('candidate withdrawal', () => {
  const application: JobApplication = {id:'a',jobId:'j',jobSeekerId:'c',status:'SUBMITTED',appliedAt:'2026-12-01'};
  function setup() {
    const repo={withdraw:vi.fn((): Observable<JobApplication>=>of({...application,status:'WITHDRAWN'}))};
    TestBed.configureTestingModule({providers:[WithdrawApplicationStore,{provide:JOB_SEEKER_REPOSITORY,useValue:repo}]});
    return {store:TestBed.inject(WithdrawApplicationStore),repo};
  }
  beforeEach(()=>localStorage.clear());
  it('requires confirmation, permits cancellation and rejects terminal selections', async()=>{
    const {store,repo}=setup();
    expect(await store.confirm()).toBeNull();
    store.select(application);expect(repo.withdraw).not.toHaveBeenCalled();store.cancel();
    expect(store.selected()).toBeNull();
    for(const status of ['HIRED','REJECTED','WITHDRAWN'] as const){store.select({...application,status});expect(store.selected()).toBeNull();expect(canWithdrawApplication(status)).toBe(false);}
    expect(nextApplicationStatuses('WITHDRAWN')).toEqual([]);
    expect(canWithdrawApplication('REVIEWING')).toBe(true);
  });
  it('guards duplicate submissions and sends the observed status',async()=>{
    const {store,repo}=setup();const pending=new Subject<JobApplication>();repo.withdraw.mockReturnValue(pending);
    store.select(application);const first=store.confirm();store.cancel();store.select({...application,id:'other'});
    expect(await store.confirm()).toBeNull();expect(store.selected()?.id).toBe('a');expect(repo.withdraw).toHaveBeenCalledExactlyOnceWith('a','SUBMITTED');
    pending.next({...application,status:'WITHDRAWN'});pending.complete();expect((await first)?.status).toBe('WITHDRAWN');expect(store.notice()).toContain('history');expect(store.selected()).toBeNull();
  });
  it('preserves confirmation and permits retry after failure',async()=>{
    const{store,repo}=setup();store.select(application);repo.withdraw.mockReturnValueOnce(throwError(()=>new Error('Conflict')));
    expect(await store.confirm()).toBeNull();expect(store.error()).toContain('latest status');expect(store.selected()).toEqual(application);expect(store.busy()).toBe(false);
    expect((await store.confirm())?.status).toBe('WITHDRAWN');
  });
});
