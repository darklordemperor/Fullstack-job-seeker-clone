import { Observable } from 'rxjs';
import { CompanyCard,PublicCompany,CompanyFollow,FollowedCompany } from '../company.model';
import { Job } from '../job.model';
import { PagedResponse } from '../page.model';
export interface CompanyHighlights {
  industry: string | null;
  companySize: string | null;
  foundedYear: number | null;
  benefits: string[];
  updatedAt: string | null;
}

export interface CompanyRepositoryPort {
  directory(query:string,page:number):Observable<PagedResponse<CompanyCard>>;
  profile(id:string):Observable<PublicCompany>;
  highlights?(id:string):Observable<CompanyHighlights>;
  ownHighlights?():Observable<CompanyHighlights>;
  saveHighlights?(payload: Omit<CompanyHighlights, 'updatedAt'>):Observable<CompanyHighlights>;
  jobs(id:string,page:number):Observable<PagedResponse<Job>>;
  state(id:string):Observable<CompanyFollow>;
  follow(id:string,alertsEnabled:boolean):Observable<CompanyFollow>;
  unfollow(id:string):Observable<void>;
  following(page:number):Observable<PagedResponse<FollowedCompany>>;
}
