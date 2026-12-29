import type { Observable } from 'rxjs';

export interface ApplicantTagNoteRepositoryPort {
  listTags(applicationId: string): Observable<string[]>;
  addTag(applicationId: string, tag: string): Observable<string[]>;
  removeTag(applicationId: string, tag: string): Observable<string[]>;
  getCandidateNote(applicationId: string): Observable<string>;
  saveCandidateNote(applicationId: string, note: string): Observable<string>;
}
