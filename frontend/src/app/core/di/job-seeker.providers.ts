import { Provider } from '@angular/core';
import { ApplicantTagNoteRepository } from '../../data/applicant-tag-note.repository';
import { CandidateLinksRepository } from '../../data/candidate-links.repository';
import { InterviewRepository } from '../../data/interview.repository';
import { MessagingRepository } from '../../data/messaging.repository';
import { OfferRepository } from '../../data/offer.repository';
import { RecommendationRepository } from '../../data/recommendation.repository';
import { SavedJobNoteRepository } from '../../data/saved-job-note.repository';
import { SavedSearchRepository } from '../../data/saved-search.repository';
import {
  APPLICANT_TAG_NOTE_REPOSITORY,
  CANDIDATE_LINKS_REPOSITORY,
  INTERVIEW_REPOSITORY,
  MESSAGING_REPOSITORY,
  OFFER_REPOSITORY,
  RECOMMENDATION_REPOSITORY,
  SAVED_JOB_NOTE_REPOSITORY,
  SAVED_SEARCH_REPOSITORY,
} from './repository.tokens';

export function provideJobSeekerRepositories(): Provider[] {
  return [
    { provide: APPLICANT_TAG_NOTE_REPOSITORY, useExisting: ApplicantTagNoteRepository },
    { provide: CANDIDATE_LINKS_REPOSITORY, useExisting: CandidateLinksRepository },
    { provide: INTERVIEW_REPOSITORY, useExisting: InterviewRepository },
    { provide: MESSAGING_REPOSITORY, useExisting: MessagingRepository },
    { provide: OFFER_REPOSITORY, useExisting: OfferRepository },
    { provide: RECOMMENDATION_REPOSITORY, useExisting: RecommendationRepository },
    { provide: SAVED_JOB_NOTE_REPOSITORY, useExisting: SavedJobNoteRepository },
    { provide: SAVED_SEARCH_REPOSITORY, useExisting: SavedSearchRepository },
  ];
}
