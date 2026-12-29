import { Provider } from '@angular/core';
import { AccountRepository } from '../../data/account.repository';
import { AnnouncementRepository } from '../../data/announcement.repository';
import { AuthRepository } from '../../data/auth.repository';
import { CompanyRepository } from '../../data/company.repository';
import { JobReportRepository } from '../../data/job-report.repository';
import { JobRepository } from '../../data/job.repository';
import { JobSeekerRepository } from '../../data/job-seeker.repository';
import { NotificationRepository } from '../../data/notification.repository';
import { ResumeRepository } from '../../data/resume.repository';
import { ScreeningRepository } from '../../data/screening.repository';
import { SessionRepository } from '../../data/session.repository';
import {
  ACCOUNT_REPOSITORY,
  ANNOUNCEMENT_REPOSITORY,
  AUTH_REPOSITORY,
  COMPANY_REPOSITORY,
  JOB_REPORT_REPOSITORY,
  JOB_REPOSITORY,
  JOB_SEEKER_REPOSITORY,
  NOTIFICATION_REPOSITORY,
  RESUME_REPOSITORY,
  SCREENING_REPOSITORY,
  SESSION_REPOSITORY,
} from './repository.tokens';

/** Core root providers needed across public & shell routes. */
export function provideRepositories(): Provider[] {
  return [
    { provide: ACCOUNT_REPOSITORY, useExisting: AccountRepository },
    { provide: ANNOUNCEMENT_REPOSITORY, useExisting: AnnouncementRepository },
    { provide: AUTH_REPOSITORY, useExisting: AuthRepository },
    { provide: COMPANY_REPOSITORY, useExisting: CompanyRepository },
    { provide: JOB_REPORT_REPOSITORY, useExisting: JobReportRepository },
    { provide: JOB_REPOSITORY, useExisting: JobRepository },
    { provide: JOB_SEEKER_REPOSITORY, useExisting: JobSeekerRepository },
    { provide: NOTIFICATION_REPOSITORY, useExisting: NotificationRepository },
    { provide: RESUME_REPOSITORY, useExisting: ResumeRepository },
    { provide: SCREENING_REPOSITORY, useExisting: ScreeningRepository },
    { provide: SESSION_REPOSITORY, useExisting: SessionRepository },
  ];
}
