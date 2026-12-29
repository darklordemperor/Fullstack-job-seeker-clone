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

export interface CompanyReviewItem {
  id: string;
  employerId: string;
  rating: number;
  title: string;
  pros: string | null;
  cons: string | null;
  createdAt: string;
  mine: boolean;
}

export interface CompanyReviewsSummary {
  employerId: string;
  averageRating: number;
  reviewCount: number;
  reviews: CompanyReviewItem[];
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
  reviews?(id:string):Observable<CompanyReviewsSummary>;
  saveReview?(id:string, payload: { rating: number; title: string; pros?: string; cons?: string }):Observable<CompanyReviewItem>;
  deleteReview?(id:string):Observable<void>;
}
