import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { CompanyRepository } from './company.repository';

describe('Company HTTP contract',()=>{
  let repo:CompanyRepository,http:HttpTestingController;
  beforeEach(()=>{TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});repo=TestBed.inject(CompanyRepository);http=TestBed.inject(HttpTestingController);});
  afterEach(()=>http.verify());
  it('encodes public IDs and sends paginated literal queries',async()=>{
    const directory=firstValueFrom(repo.directory('%_',2));const search=http.expectOne('/api/companies?q=%25_&page=2&size=12');search.flush({data:{content:[],page:2}});expect((await directory).content).toEqual([]);
    const profile=firstValueFrom(repo.profile('a/b'));http.expectOne('/api/companies/a%2Fb').flush({data:{id:'a/b'}});expect((await profile).id).toBe('a/b');
    const jobs=firstValueFrom(repo.jobs('a/b',1));http.expectOne('/api/companies/a%2Fb/jobs?page=1&size=8').flush({data:{content:[],page:1}});expect((await jobs).page).toBe(1);
  });
  it('scopes private state and sends only the explicit alert choice',async()=>{
    const state=firstValueFrom(repo.state('a/b'));http.expectOne('/api/job-seeker/companies/a%2Fb/follow').flush({data:{following:false,alertsEnabled:false}});expect((await state).following).toBe(false);
    const follow=firstValueFrom(repo.follow('a/b',false));const write=http.expectOne('/api/job-seeker/companies/a%2Fb/follow');expect(write.request.method).toBe('PUT');expect(write.request.body).toEqual({alertsEnabled:false});write.flush({data:{following:true,alertsEnabled:false}});await follow;
    const list=firstValueFrom(repo.following(3));http.expectOne('/api/job-seeker/following?page=3&size=12').flush({data:{content:[],page:3}});expect((await list).content).toEqual([]);
    const removal=firstValueFrom(repo.unfollow('a/b'));const deletion=http.expectOne('/api/job-seeker/companies/a%2Fb/follow');expect(deletion.request.method).toBe('DELETE');deletion.flush({data:null});await removal;
  });
  it('propagates failed requests instead of inventing empty results',async()=>{
    const profile=firstValueFrom(repo.profile('missing'));const failure=expect(profile).rejects.toMatchObject({status:404});http.expectOne('/api/companies/missing').flush({}, {status:404,statusText:'Not found'});await failure;
  });
});
