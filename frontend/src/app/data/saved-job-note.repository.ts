import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { SavedJobNote, SavedJobNoteRepositoryPort, SavedJobPriority } from '../domain/repositories/saved-job-note.repository.port';
import { ApiResponse } from './dto/api-response';

@Injectable({ providedIn: 'root' })
export class SavedJobNoteRepository implements SavedJobNoteRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/job-seeker/saved-jobs`;

  listNotes(): Observable<SavedJobNote[]> {
    return this.http.get<ApiResponse<SavedJobNote[]>>(`${this.api}/notes`).pipe(map(r => r.data));
  }

  saveNote(jobId: string, priority: SavedJobPriority, note: string): Observable<SavedJobNote> {
    return this.http.put<ApiResponse<SavedJobNote>>(`${this.api}/${encodeURIComponent(jobId)}/note`, { priority, note }).pipe(map(r => r.data));
  }

  deleteNote(jobId: string): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.api}/${encodeURIComponent(jobId)}/note`).pipe(map(() => undefined));
  }
}
