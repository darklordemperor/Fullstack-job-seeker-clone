import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { RECOMMENDATION_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { RecommendationResult } from '../../../domain/recommendation.model';
import { RecommendationsStore } from './recommendations.store';

const empty:RecommendationResult={enabled:false,hasCriteria:false,jobs:{content:[],page:0,totalPages:1,totalElements:0}};
const result:RecommendationResult={enabled:true,hasCriteria:true,jobs:{content:[{job:{id:'j',employerId:'e',title:'Java',description:'Engineer',status:'ACTIVE',createdAt:'2026-12-01T00:00:00Z'},matchedSkills:['java'],locationMatch:true,salaryMatch:false,score:35}],page:0,totalPages:1,totalElements:1}};
describe('Recommendation workflow state',()=>{
  const repo={recommend:vi.fn()};
  beforeEach(()=>{vi.resetAllMocks();repo.recommend.mockReturnValue(of(result));TestBed.configureTestingModule({providers:[RecommendationsStore,{provide:RECOMMENDATION_REPOSITORY,useValue:repo}]});TestBed.inject(LanguageService).current.set('EN');});
  it('retains server evidence and distinguishes disabled from incomplete profiles',async()=>{
    const store=TestBed.inject(RecommendationsStore);await store.load();expect(store.items()).toEqual(result.jobs.content);expect(store.total()).toBe(1);
    repo.recommend.mockReturnValue(of(empty));await store.load();expect(store.enabled()).toBe(false);expect(store.items()).toHaveLength(0);
    repo.recommend.mockReturnValue(of({...empty,enabled:true}));await store.load();expect(store.enabled()).toBe(true);expect(store.hasCriteria()).toBe(false);
  });
  it('recovers an emptied final page without fabricating candidates',async()=>{
    const store=TestBed.inject(RecommendationsStore);repo.recommend.mockReturnValueOnce(of({...result,jobs:{...result.jobs,content:[],page:5,totalPages:2}})).mockReturnValueOnce(of({...result,jobs:{...result.jobs,page:1,totalPages:2}}));
    await store.load(5);expect(repo.recommend).toHaveBeenLastCalledWith(1);expect(store.page()).toBe(1);expect(store.items()).toHaveLength(1);
  });
  it('does not retry a disabled or cold-start out-of-range request',async()=>{
    const store=TestBed.inject(RecommendationsStore);repo.recommend.mockReturnValue(of({...empty,jobs:{...empty.jobs,page:4}}));await store.load(4);expect(repo.recommend).toHaveBeenCalledTimes(1);expect(store.enabled()).toBe(false);
  });
  it('clears former data on failed queries and accepts an explicit retry',async()=>{
    const store=TestBed.inject(RecommendationsStore);await store.load();repo.recommend.mockReturnValue(throwError(()=>new Error('offline')));await store.load();expect(store.enabled()).toBeNull();expect(store.items()).toHaveLength(0);expect(store.error()).toContain('retry');expect(store.loading()).toBe(false);
    repo.recommend.mockReturnValue(of(result));await store.load();expect(store.error()).toBe('');expect(store.items()).toHaveLength(1);
  });
  it('invalidates former-session queries and ignores responses after destruction',async()=>{
    const store=TestBed.inject(RecommendationsStore),old=new Subject<RecommendationResult>();repo.recommend.mockReturnValueOnce(old);const pending=store.load();repo.recommend.mockReturnValue(of(empty));await store.load();old.next(result);old.complete();await pending;expect(store.enabled()).toBe(false);expect(store.items()).toHaveLength(0);
    const later=new Subject<RecommendationResult>();repo.recommend.mockReturnValue(later);const next=store.load();store.dispose();later.next(result);later.complete();await next;expect(store.items()).toHaveLength(0);
  });
});
