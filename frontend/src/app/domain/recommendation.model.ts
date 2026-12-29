import { Job } from './job.model';
import { PagedResponse } from './page.model';

export interface RecommendedJob { job: Job; matchedSkills: string[]; locationMatch: boolean; salaryMatch: boolean; score: number; }
export interface RecommendationResult { enabled: boolean; hasCriteria: boolean; jobs: PagedResponse<RecommendedJob>; }
