import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import { RecommendationRepositoryPort } from '../domain/repositories/recommendation.repository.port';
import { RecommendationResult } from '../domain/recommendation.model';
import { ApiResponse } from './dto/api-response';
import { environment } from '../../environments/environment';

@Injectable({providedIn:'root'})
export class RecommendationRepository implements RecommendationRepositoryPort {
  private readonly http=inject(HttpClient);
  recommend(page: number) {return this.http.get<ApiResponse<RecommendationResult>>(environment.apiUrl+'/job-seeker/recommendations',{params:{page,size:8}}).pipe(map(value=>value.data));}
}
