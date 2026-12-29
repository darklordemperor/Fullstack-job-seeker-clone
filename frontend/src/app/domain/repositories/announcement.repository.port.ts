import { Observable } from 'rxjs';

export type AnnouncementSeverity = 'INFO' | 'WARNING' | 'MAINTENANCE';

export interface AnnouncementView {
  id: string;
  title: string;
  message: string;
  severity: AnnouncementSeverity;
  active: boolean;
  createdAt: string;
}

export interface AnnouncementRepositoryPort {
  listActive(): Observable<AnnouncementView[]>;
  listAll(): Observable<AnnouncementView[]>;
  create(payload: { title: string; message: string; severity: AnnouncementSeverity }): Observable<AnnouncementView>;
  deactivate(id: string): Observable<void>;
}
