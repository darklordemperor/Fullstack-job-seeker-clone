export interface AdminStats {
  totalUsers: number;
  totalJobSeekers: number;
  totalEmployers: number;
  totalJobs: number;
  activeJobs: number;
  totalApplications: number;
  newUsersThisMonth: number;
  newJobsThisMonth: number;
}
export interface AdminJob {
  id: string;
  title: string;
  companyName: string;
  location: string | null;
  status: 'DRAFT' | 'ACTIVE' | 'CLOSED';
  createdAt: string;
}
