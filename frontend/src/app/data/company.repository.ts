import { Injectable,inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import { CompanyHighlights, CompanyRepositoryPort, CompanyReviewItem, CompanyReviewsSummary } from '../domain/repositories/company.repository.port';
import { CompanyCard,PublicCompany,CompanyFollow,FollowedCompany } from '../domain/company.model';
import { Job } from '../domain/job.model';
import { PagedResponse } from '../domain/page.model';
import { ApiResponse } from './dto/api-response';
import { environment } from '../../environments/environment';
@Injectable({providedIn:'root'})
export class CompanyRepository implements CompanyRepositoryPort {
  private readonly http=inject(HttpClient);private readonly api=environment.apiUrl;
  directory(q:string,page:number){return this.http.get<ApiResponse<PagedResponse<CompanyCard>>>(`${this.api}/companies`,{params:{q,page,size:12}}).pipe(map(value=>value.data));}
  profile(id:string){return this.http.get<ApiResponse<PublicCompany>>(`${this.api}/companies/${encodeURIComponent(id)}`).pipe(map(value=>value.data));}
  highlights(id:string){return this.http.get<ApiResponse<CompanyHighlights>>(`${this.api}/companies/${encodeURIComponent(id)}/highlights`).pipe(map(value=>value.data));}
  ownHighlights(){return this.http.get<ApiResponse<CompanyHighlights>>(`${this.api}/employer/company/highlights`).pipe(map(value=>value.data));}
  saveHighlights(payload: Omit<CompanyHighlights, 'updatedAt'>){return this.http.put<ApiResponse<CompanyHighlights>>(`${this.api}/employer/company/highlights`, payload).pipe(map(value=>value.data));}
  jobs(id:string,page:number){return this.http.get<ApiResponse<PagedResponse<Job>>>(`${this.api}/companies/${encodeURIComponent(id)}/jobs`,{params:{page,size:8}}).pipe(map(value=>value.data));}
  state(id:string){return this.http.get<ApiResponse<CompanyFollow>>(`${this.api}/job-seeker/companies/${encodeURIComponent(id)}/follow`).pipe(map(value=>value.data));}
  follow(id:string,alertsEnabled:boolean){return this.http.put<ApiResponse<CompanyFollow>>(`${this.api}/job-seeker/companies/${encodeURIComponent(id)}/follow`,{alertsEnabled}).pipe(map(value=>value.data));}
  unfollow(id:string){return this.http.delete<ApiResponse<void>>(`${this.api}/job-seeker/companies/${encodeURIComponent(id)}/follow`).pipe(map(value=>value.data));}
  following(page:number){return this.http.get<ApiResponse<PagedResponse<FollowedCompany>>>(`${this.api}/job-seeker/following`,{params:{page,size:12}}).pipe(map(value=>value.data));}
  reviews(id:string){return this.http.get<ApiResponse<CompanyReviewsSummary>>(`${this.api}/companies/${encodeURIComponent(id)}/reviews`).pipe(map(value=>value.data));}
  saveReview(id:string, payload: { rating: number; title: string; pros?: string; cons?: string }){return this.http.put<ApiResponse<CompanyReviewItem>>(`${this.api}/job-seeker/companies/${encodeURIComponent(id)}/reviews`, payload).pipe(map(value=>value.data));}
  deleteReview(id:string){return this.http.delete<ApiResponse<void>>(`${this.api}/job-seeker/companies/${encodeURIComponent(id)}/reviews`).pipe(map(()=>undefined));}
}
