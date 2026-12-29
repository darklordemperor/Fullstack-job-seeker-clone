import { Provider } from '@angular/core';
import { ApplicantTagNoteRepository } from '../../data/applicant-tag-note.repository';
import { CandidateDiscoveryRepository } from '../../data/candidate-discovery.repository';
import { CandidateLinksRepository } from '../../data/candidate-links.repository';
import { EmployerRepository } from '../../data/employer.repository';
import { EmployerTeamRepository } from '../../data/employer-team.repository';
import { HiringAnalyticsRepository } from '../../data/hiring-analytics.repository';
import { InterviewRepository } from '../../data/interview.repository';
import { JobTemplateRepository } from '../../data/job-template.repository';
import { MessagingRepository } from '../../data/messaging.repository';
import { OfferRepository } from '../../data/offer.repository';
import { ScorecardRepository } from '../../data/scorecard.repository';
import {
  APPLICANT_TAG_NOTE_REPOSITORY,
  CANDIDATE_DISCOVERY_REPOSITORY,
  CANDIDATE_LINKS_REPOSITORY,
  EMPLOYER_REPOSITORY,
  EMPLOYER_TEAM_REPOSITORY,
  HIRING_ANALYTICS_REPOSITORY,
  INTERVIEW_REPOSITORY,
  JOB_TEMPLATE_REPOSITORY,
  MESSAGING_REPOSITORY,
  OFFER_REPOSITORY,
  SCORECARD_REPOSITORY,
} from './repository.tokens';

export function provideEmployerRepositories(): Provider[] {
  return [
    { provide: APPLICANT_TAG_NOTE_REPOSITORY, useExisting: ApplicantTagNoteRepository },
    { provide: CANDIDATE_DISCOVERY_REPOSITORY, useExisting: CandidateDiscoveryRepository },
    { provide: CANDIDATE_LINKS_REPOSITORY, useExisting: CandidateLinksRepository },
    { provide: EMPLOYER_REPOSITORY, useExisting: EmployerRepository },
    { provide: EMPLOYER_TEAM_REPOSITORY, useExisting: EmployerTeamRepository },
    { provide: HIRING_ANALYTICS_REPOSITORY, useExisting: HiringAnalyticsRepository },
    { provide: INTERVIEW_REPOSITORY, useExisting: InterviewRepository },
    { provide: JOB_TEMPLATE_REPOSITORY, useExisting: JobTemplateRepository },
    { provide: MESSAGING_REPOSITORY, useExisting: MessagingRepository },
    { provide: OFFER_REPOSITORY, useExisting: OfferRepository },
    { provide: SCORECARD_REPOSITORY, useExisting: ScorecardRepository },
  ];
}
