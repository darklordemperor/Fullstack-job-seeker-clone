import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { RecommendationRepository } from './recommendation.repository';

describe('Recommendation HTTP boundary',()=>{
  let repo:RecommendationRepository,http:HttpTestingController;
  beforeEach(()=>{TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});repo=TestBed.inject(RecommendationRepository);http=TestBed.inject(HttpTestingController);});
  afterEach(()=>http.verify());
  it('uses an owned paged query without sending profile or account IDs',async()=>{
    const pending=firstValueFrom(repo.recommend(2));const request=http.expectOne('/api/job-seeker/recommendations?page=2&size=8');expect(request.request.method).toBe('GET');expect(request.request.body).toBeNull();request.flush({data:{enabled:false,hasCriteria:false,jobs:{content:[],page:2,totalElements:0,totalPages:1}}});expect((await pending).jobs.content).toEqual([]);
  });
  it('propagates failures without returning empty or sample success',async()=>{
    const pending=firstValueFrom(repo.recommend(0));const failure=expect(pending).rejects.toMatchObject({status:503});http.expectOne('/api/job-seeker/recommendations?page=0&size=8').flush({}, {status:503,statusText:'Unavailable'});await failure;
  });
});
