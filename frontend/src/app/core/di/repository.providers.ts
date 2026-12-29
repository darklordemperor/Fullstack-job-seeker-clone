import { Provider } from '@angular/core';
import { JobTemplateRepository } from '../../data/job-template.repository';
import { JOB_TEMPLATE_REPOSITORY } from './repository.tokens';
import { CandidateLinksRepository } from '../../data/candidate-links.repository';
import { CANDIDATE_LINKS_REPOSITORY } from './repository.tokens';
import { ApplicantTagNoteRepository } from '../../data/applicant-tag-note.repository';
import { APPLICANT_TAG_NOTE_REPOSITORY } from './repository.tokens';
import { AdminAuditRepository } from '../../data/admin-audit.repository';
import { ADMIN_AUDIT_REPOSITORY } from './repository.tokens';
import { EmployerTeamRepository } from '../../data/employer-team.repository';
import { EMPLOYER_TEAM_REPOSITORY } from './repository.tokens';
import { ScreeningRepository } from '../../data/screening.repository';
import { SCREENING_REPOSITORY } from './repository.tokens';
import { OfferRepository } from '../../data/offer.repository';
import { OFFER_REPOSITORY } from './repository.tokens';
import { MessagingRepository } from '../../data/messaging.repository';
import { MESSAGING_REPOSITORY } from './repository.tokens';
import { RecommendationRepository } from '../../data/recommendation.repository';
import { RECOMMENDATION_REPOSITORY } from './repository.tokens';
import { CandidateDiscoveryRepository } from '../../data/candidate-discovery.repository';
import { CANDIDATE_DISCOVERY_REPOSITORY } from './repository.tokens';
import { CompanyRepository } from '../../data/company.repository';
import { COMPANY_REPOSITORY } from './repository.tokens';
import { AccountRepository } from '../../data/account.repository';
import { ACCOUNT_REPOSITORY } from './repository.tokens';
import { HiringAnalyticsRepository } from '../../data/hiring-analytics.repository';
import { HIRING_ANALYTICS_REPOSITORY } from './repository.tokens';
import { ScorecardRepository } from '../../data/scorecard.repository';
import { SCORECARD_REPOSITORY } from './repository.tokens';
import { ResumeRepository } from '../../data/resume.repository';
import { RESUME_REPOSITORY } from './repository.tokens';
import { SavedSearchRepository } from '../../data/saved-search.repository';
import { SAVED_SEARCH_REPOSITORY } from './repository.tokens';
import { NotificationRepository } from '../../data/notification.repository';
import { NOTIFICATION_REPOSITORY } from './repository.tokens';
import { InterviewRepository } from '../../data/interview.repository';
import { INTERVIEW_REPOSITORY } from './repository.tokens';
import { AdminRepository } from '../../data/admin.repository';
import { AuthRepository } from '../../data/auth.repository';
import { EmployerRepository } from '../../data/employer.repository';
import { JobRepository } from '../../data/job.repository';
import { JobSeekerRepository } from '../../data/job-seeker.repository';
import { SessionRepository } from '../../data/session.repository';
import { ADMIN_REPOSITORY, AUTH_REPOSITORY, EMPLOYER_REPOSITORY, JOB_REPOSITORY, JOB_SEEKER_REPOSITORY, SESSION_REPOSITORY } from './repository.tokens';

/** Composition root: bind application contracts to the live HTTP adapters. */
export function provideRepositories(): Provider[] {
  return [
    { provide: JOB_TEMPLATE_REPOSITORY, useExisting: JobTemplateRepository },
    { provide: CANDIDATE_LINKS_REPOSITORY, useExisting: CandidateLinksRepository },
    { provide: APPLICANT_TAG_NOTE_REPOSITORY, useExisting: ApplicantTagNoteRepository },
    { provide: ADMIN_AUDIT_REPOSITORY, useExisting: AdminAuditRepository },
    { provide: EMPLOYER_TEAM_REPOSITORY, useExisting: EmployerTeamRepository },
    { provide: SCREENING_REPOSITORY, useExisting: ScreeningRepository },
    { provide: OFFER_REPOSITORY, useExisting: OfferRepository },
    { provide: MESSAGING_REPOSITORY, useExisting: MessagingRepository },
    { provide: RECOMMENDATION_REPOSITORY, useExisting: RecommendationRepository },
    { provide: CANDIDATE_DISCOVERY_REPOSITORY, useExisting: CandidateDiscoveryRepository },
    { provide: COMPANY_REPOSITORY, useExisting: CompanyRepository },
    { provide: ACCOUNT_REPOSITORY, useExisting: AccountRepository },
    { provide: HIRING_ANALYTICS_REPOSITORY, useExisting: HiringAnalyticsRepository },
    { provide: SCORECARD_REPOSITORY, useExisting: ScorecardRepository },
    { provide: RESUME_REPOSITORY, useExisting: ResumeRepository },
    { provide: SAVED_SEARCH_REPOSITORY, useExisting: SavedSearchRepository },
    { provide: NOTIFICATION_REPOSITORY, useExisting: NotificationRepository },
    { provide: INTERVIEW_REPOSITORY, useExisting: InterviewRepository },
    { provide: ADMIN_REPOSITORY, useExisting: AdminRepository },
    { provide: AUTH_REPOSITORY, useExisting: AuthRepository },
    { provide: EMPLOYER_REPOSITORY, useExisting: EmployerRepository },
    { provide: JOB_REPOSITORY, useExisting: JobRepository },
    { provide: JOB_SEEKER_REPOSITORY, useExisting: JobSeekerRepository },
    { provide: SESSION_REPOSITORY, useExisting: SessionRepository },
  ];
}
