export type JobStatus = 'ACTIVE' | 'CLOSED' | 'DRAFT';
export const employmentTypes = ['FULL_TIME','PART_TIME','CONTRACT','INTERNSHIP','TEMPORARY'] as const;
export const workModes = ['ON_SITE','HYBRID','REMOTE'] as const;
export const jobSorts = ['NEWEST','OLDEST','SALARY_HIGH','SALARY_LOW'] as const;
export type EmploymentType = typeof employmentTypes[number];
export type WorkMode = typeof workModes[number];
export type JobSort = typeof jobSorts[number];

export interface SalaryRange {
  min?: number | null;
  max?: number | null;
  currency: string;
}

export interface Job {
  id: string;
  employerId: string;
  title: string;
  description: string;
  companyName?: string;
  location?: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string | null;
  status: JobStatus;
  createdAt: string;
  industry?: string;
  imageUrl?: string;
  applicants?: number;
  employmentType?: EmploymentType | null;
  workMode?: WorkMode | null;
}

export interface JobFilter {
  q?: string;
  location?: string;
  page?: number;
  size?: number;
  salaryMin?: number | null;
  salaryMax?: number | null;
  currency?: string;
  employmentType?: EmploymentType | null;
  workMode?: WorkMode | null;
  sort?: JobSort;
  postedWithinDays?: number | null;
}
