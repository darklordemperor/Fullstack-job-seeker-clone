import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { CANDIDATE_DISCOVERY_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { DiscoveredCandidate } from '../../../domain/candidate-discovery.model';
import { CandidatesStore } from './candidates.store';

const candidate:DiscoveredCandidate={id:'a',displayName:'Candidate',location:'Bangkok',summary:'Engineer',skills:['Java']};
const filters={q:'Java',location:'Bangkok',skill:'Java'};
const page={content:[candidate],page:0,totalElements:1,totalPages:1};
describe('Candidate discovery workflow',()=>{
  const repo={search:vi.fn(),find:vi.fn()};
  beforeEach(()=>{vi.resetAllMocks();repo.search.mockReturnValue(of(page));repo.find.mockReturnValue(of(candidate));TestBed.configureTestingModule({providers:[CandidatesStore,{provide:CANDIDATE_DISCOVERY_REPOSITORY,useValue:repo}]});TestBed.inject(LanguageService).current.set('EN');});
  it('loads literal filters, checks live consent for details and closes safely',async()=>{
    const store=TestBed.inject(CandidatesStore);await store.load(filters,2);expect(repo.search).toHaveBeenCalledWith(filters,2);expect(store.items()).toEqual([candidate]);
    await store.view('a');expect(repo.find).toHaveBeenCalledWith('a');expect(store.selected()).toEqual(candidate);store.close();expect(store.selected()).toBeNull();
  });
  it('removes stale consent-revoked cards and never falls back to cached details',async()=>{
    const store=TestBed.inject(CandidatesStore);await store.load(filters);await store.view('a');repo.find.mockReturnValue(throwError(()=>({status:404})));await store.view('a');
    expect(store.selected()).toBeNull();expect(store.items()).toHaveLength(0);expect(store.total()).toBe(0);expect(store.detailError()).toContain('no longer available');
  });
  it('clears old results on query error and retains no former private profile',async()=>{
    const store=TestBed.inject(CandidatesStore);await store.load(filters);await store.view('a');repo.search.mockReturnValue(throwError(()=>new Error()));await store.load({...filters,q:'other'});
    expect(store.items()).toHaveLength(0);expect(store.selected()).toBeNull();expect(store.error()).toContain('retry');expect(store.loading()).toBe(false);
    repo.find.mockReturnValue(throwError(()=>({status:503})));await store.view('a');expect(store.detailError()).toContain('Unable to open');
  });
  it.each([{...filters,q:'x'.repeat(151)},{...filters,location:'x'.repeat(181)},{...filters,skill:'x'.repeat(121)}])('rejects oversized filters before querying',async(value)=>{
    const store=TestBed.inject(CandidatesStore);await store.load(value);expect(repo.search).not.toHaveBeenCalled();expect(store.error()).toContain('too long');expect(store.loading()).toBe(false);
  });
  it('ignores stale searches, details, closed selections and disposed sessions',async()=>{
    const store=TestBed.inject(CandidatesStore),old=new Subject<typeof page>();repo.search.mockReturnValueOnce(old);const pending=store.load(filters);await store.view('a');expect(repo.find).not.toHaveBeenCalled();
    await store.load({...filters,q:'new'});old.next({...page,content:[{...candidate,id:'old'}]});old.complete();await pending;expect(store.items()[0].id).toBe('a');
    const details=new Subject<DiscoveredCandidate>();repo.find.mockReturnValue(details);const opening=store.view('a');store.close();details.next(candidate);details.complete();await opening;expect(store.selected()).toBeNull();
    const later=new Subject<DiscoveredCandidate>();repo.find.mockReturnValue(later);const next=store.view('a');store.dispose();later.next(candidate);later.complete();await next;expect(store.selected()).toBeNull();
  });
});
