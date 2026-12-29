import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { COMPANY_REPOSITORY } from '../../core/di/repository.tokens';
import { CompanyStore } from './company.store';
import { FollowingStore } from './following.store';
import { CompanyFollow } from '../../domain/company.model';
import { LanguageService } from '../../core/i18n/language.service';

const company = {id:'c',companyName:'Company',location:'Bangkok',website:'',description:'',activeJobs:0};
const page = {content:[],page:0,totalPages:1,totalElements:0};
describe('Company following state', () => {
  const repo = {profile:vi.fn(),jobs:vi.fn(),state:vi.fn(),follow:vi.fn(),unfollow:vi.fn(),following:vi.fn()};
  beforeEach(() => {
    vi.resetAllMocks();
    repo.profile.mockReturnValue(of(company)); repo.jobs.mockReturnValue(of(page)); repo.state.mockReturnValue(of({following:false,alertsEnabled:false}));
    repo.following.mockReturnValue(of({...page,content:[{...company,available:true,alertsEnabled:false}]}));repo.unfollow.mockReturnValue(of(undefined));
    TestBed.configureTestingModule({providers:[CompanyStore,FollowingStore,{provide:COMPANY_REPOSITORY,useValue:repo}]});
    TestBed.inject(LanguageService).current.set('EN');
  });
  it('defaults alerts off, prevents repeated writes and retains the successful state on failure',async()=>{
    const store=TestBed.inject(CompanyStore);await store.saveFollow(true);expect(repo.follow).not.toHaveBeenCalled();
    await store.load('c',0,true);expect(store.follow()?.alertsEnabled).toBe(false);
    const pending=new Subject<CompanyFollow>();repo.follow.mockReturnValue(pending);
    const save=store.saveFollow(true);await store.saveFollow(true);expect(repo.follow).toHaveBeenCalledTimes(1);
    pending.next({following:true,alertsEnabled:true});pending.complete();await save;expect(store.notice()).toContain('future');
    repo.follow.mockReturnValue(throwError(()=>new Error('offline')));await store.saveFollow(false);expect(store.follow()?.alertsEnabled).toBe(true);expect(store.actionError()).toBeTruthy();
    await store.unfollow();expect(store.follow()).toEqual({following:false,alertsEnabled:false});await store.unfollow();expect(repo.unfollow).toHaveBeenCalledTimes(1);
  });
  it('isolates partial failures and never permits writes from unknown follow state',async()=>{
    const store=TestBed.inject(CompanyStore);repo.jobs.mockReturnValue(throwError(()=>new Error()));repo.state.mockReturnValue(throwError(()=>new Error()));
    await store.load('c',0,true);expect(store.profile()).toEqual(company);expect(store.jobsError()).toBeTruthy();expect(store.followError()).toBeTruthy();await store.saveFollow(true);expect(repo.follow).not.toHaveBeenCalled();
    repo.profile.mockReturnValue(throwError(()=>({status:404})));await store.load('missing',0,false);expect(store.error()).toContain('unavailable');expect(store.follow()).toBeNull();
  });
  it('ignores former session results and writes after disposal',async()=>{
    const store=TestBed.inject(CompanyStore),old=new Subject<typeof company>();repo.profile.mockReturnValueOnce(old);const pending=store.load('old',0,true);
    await store.load('c',0,false);old.next({...company,id:'old'});old.complete();await pending;expect(store.profile()?.id).toBe('c');expect(store.follow()).toBeNull();
    await store.load('c',0,true);const save=new Subject<CompanyFollow>();repo.follow.mockReturnValue(save);const write=store.saveFollow(true);store.dispose();save.next({following:true,alertsEnabled:true});save.complete();await write;expect(store.follow()?.following).toBe(false);
  });
  it('recovers the final following page and preserves rows on failed changes',async()=>{
    const store=TestBed.inject(FollowingStore);repo.following.mockReturnValueOnce(of({...page,page:5,totalPages:2})).mockReturnValueOnce(of({...page,page:1,content:[{...company,available:true,alertsEnabled:false}]}));await store.load(5);expect(store.page()).toBe(1);expect(repo.following).toHaveBeenLastCalledWith(1);
    repo.follow.mockReturnValue(throwError(()=>new Error()));await store.update('c',true);expect(store.companies()[0].alertsEnabled).toBe(false);expect(store.error()).toBeTruthy();
    repo.follow.mockReturnValue(of({following:true,alertsEnabled:true}));await store.update('c',true);expect(store.companies()[0].alertsEnabled).toBe(true);
    repo.unfollow.mockReturnValueOnce(throwError(()=>new Error()));await store.unfollow('c');expect(store.companies()).toHaveLength(1);
    repo.following.mockReturnValue(of(page));await store.unfollow('c');expect(store.companies()).toHaveLength(0);
  });
  it('clears private rows on reload and reports query failures',async()=>{
    const store=TestBed.inject(FollowingStore);await store.load();repo.following.mockReturnValue(throwError(()=>new Error()));await store.load();expect(store.companies()).toHaveLength(0);expect(store.error()).toBeTruthy();expect(store.loading()).toBe(false);
    const delayed=new Subject<typeof page>();repo.following.mockReturnValue(delayed);const loading=store.load();store.dispose();delayed.next(page);delayed.complete();await loading;expect(store.companies()).toHaveLength(0);
  });
});
