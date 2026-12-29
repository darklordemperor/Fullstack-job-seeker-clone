export interface CompanyCard { id:string;companyName:string;location:string|null;activeJobs:number; }
export interface PublicCompany extends CompanyCard { website:string;description:string|null; }
export interface CompanyFollow { following:boolean;alertsEnabled:boolean; }
export interface FollowedCompany extends CompanyCard { available:boolean;alertsEnabled:boolean; }
