import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { CandidateDiscoveryRepository } from './candidate-discovery.repository';

describe('Candidate discovery HTTP boundary',()=>{
  let repo:CandidateDiscoveryRepository,http:HttpTestingController;
  beforeEach(()=>{TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});repo=TestBed.inject(CandidateDiscoveryRepository);http=TestBed.inject(HttpTestingController);});
  afterEach(()=>http.verify());
  it('sends explicit paginated fields and retains empty responses',async()=>{
    const pending=firstValueFrom(repo.search({q:'%_',location:'Bangkok',skill:'Java'},2));const request=http.expectOne('/api/employer/candidates?q=%25_&location=Bangkok&skill=Java&page=2&size=12');expect(request.request.method).toBe('GET');request.flush({data:{content:[],page:2,totalElements:0,totalPages:1}});expect((await pending).content).toEqual([]);
  });
  it('encodes direct IDs and propagates revoked-consent failures',async()=>{
    const pending=firstValueFrom(repo.find('a/b'));const failure=expect(pending).rejects.toMatchObject({status:404});http.expectOne('/api/employer/candidates/a%2Fb').flush({}, {status:404,statusText:'Not found'});await failure;
    const retry=firstValueFrom(repo.find('c'));http.expectOne('/api/employer/candidates/c').flush({data:{id:'c',skills:[]}});expect((await retry).id).toBe('c');
  });
});
