import { JobSeekerProfile } from './job-seeker-profile.model';

export interface CandidateLinks {
  portfolioUrl: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  updatedAt: string | null;
}

export interface ProfileCompletenessItem {
  key: string;
  en: string;
  th: string;
  done: boolean;
}

export interface ProfileCompletenessReport {
  score: number;
  items: ProfileCompletenessItem[];
  missing: ProfileCompletenessItem[];
}

export function evaluateProfileCompleteness(
  profile: JobSeekerProfile | null | undefined,
  links?: CandidateLinks | null,
): ProfileCompletenessReport {
  const hasLink = Boolean(
    links?.portfolioUrl?.trim() || links?.githubUrl?.trim() || links?.linkedinUrl?.trim(),
  );
  const items: ProfileCompletenessItem[] = [
    { key: 'name', en: 'Full name', th: 'ชื่อ-นามสกุล', done: Boolean(profile?.fullName?.trim()) },
    { key: 'location', en: 'Location', th: 'ที่อยู่ / จังหวัด', done: Boolean(profile?.location?.trim()) },
    { key: 'summary', en: 'Profile summary', th: 'สรุปประวัติส่วนตัว', done: Boolean(profile?.summary?.trim()) },
    { key: 'experience', en: 'Work experience', th: 'ประสบการณ์ทำงาน', done: Boolean(profile?.workExperiences?.length) },
    { key: 'education', en: 'Education', th: 'ประวัติการศึกษา', done: Boolean(profile?.educations?.length) },
    { key: 'skills', en: 'Skills', th: 'ทักษะความสามารถ', done: Boolean(profile?.skills?.length) },
    { key: 'languages', en: 'Languages', th: 'ภาษาที่สื่อสารได้', done: Boolean(profile?.languages?.length) },
    { key: 'links', en: 'Portfolio / GitHub / LinkedIn', th: 'ลิงก์ Portfolio / GitHub / LinkedIn', done: hasLink },
  ];
  const doneCount = items.filter(i => i.done).length;
  const score = Math.round((doneCount / items.length) * 100);
  return {
    score,
    items,
    missing: items.filter(i => !i.done),
  };
}
