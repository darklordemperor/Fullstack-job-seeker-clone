import { Observable } from 'rxjs';
import { RecommendationResult } from '../recommendation.model';
export interface RecommendationRepositoryPort { recommend(page: number): Observable<RecommendationResult>; }
