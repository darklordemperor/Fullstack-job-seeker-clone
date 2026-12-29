import type { Observable } from 'rxjs';

export type SavedJobPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface SavedJobNote {
  jobId: string;
  priority: SavedJobPriority;
  note: string;
  updatedAt: string;
}

export interface SavedJobNoteRepositoryPort {
  listNotes(): Observable<SavedJobNote[]>;
  saveNote(jobId: string, priority: SavedJobPriority, note: string): Observable<SavedJobNote>;
  deleteNote(jobId: string): Observable<void>;
}
