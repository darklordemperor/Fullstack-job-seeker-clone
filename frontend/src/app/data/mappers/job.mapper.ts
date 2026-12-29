import { Job } from '../../domain/job.model';

/** Explicit write allowlist; response IDs, ownership, status and enrichment are never sent. */
export function jobRequest(job:Partial<Job>):Partial<Job> {
  return {
    ...(job.title!==undefined?{title:job.title}:{}),...(job.description!==undefined?{description:job.description}:{}),
    ...(job.location!==undefined?{location:job.location}:{}),...(job.salaryMin!==undefined?{salaryMin:job.salaryMin}:{}),
    ...(job.salaryMax!==undefined?{salaryMax:job.salaryMax}:{}),...(job.salaryCurrency!==undefined?{salaryCurrency:job.salaryCurrency}:{}),
    ...(job.employmentType!==undefined?{employmentType:job.employmentType}:{}),...(job.workMode!==undefined?{workMode:job.workMode}:{}),
  };
}
