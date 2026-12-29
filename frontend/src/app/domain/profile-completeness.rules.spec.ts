import { evaluateProfileCompleteness } from './profile-completeness.rules';
import { JobSeekerProfile } from './job-seeker-profile.model';

describe('evaluateProfileCompleteness', () => {
  it('returns 0% when profile and links are empty', () => {
    const report = evaluateProfileCompleteness(null, null);
    expect(report.score).toBe(0);
    expect(report.missing.length).toBe(8);
  });

  it('returns 100% when all sections and at least one link are provided', () => {
    const profile: JobSeekerProfile = {
      fullName: 'Ada Lovelace',
      phone: '0812345678',
      location: 'Bangkok',
      summary: 'Staff Engineer',
      resumeUrl: null,
      profileImageUrl: null,
      expectedSalary: { min: 50000, max: 80000, currency: 'THB' },
      workExperiences: [{ title: 'Dev', company: 'Acme', startDate: '2024-01-01', endDate: null, description: '' }],
      educations: [{ institution: 'CU', degree: 'BSc', fieldOfStudy: 'CS', graduationYear: 2020 }],
      skills: [{ name: 'Angular' }],
      languages: [{ language: 'English', proficiency: 'Fluent' }],
      licenses: [],
    };
    const report = evaluateProfileCompleteness(profile, {
      portfolioUrl: null,
      githubUrl: 'https://github.com/ada',
      linkedinUrl: null,
      updatedAt: null,
    });
    expect(report.score).toBe(100);
    expect(report.missing).toEqual([]);
  });
});
