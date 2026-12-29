import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AnnouncementRepositoryPort,
  AnnouncementSeverity,
  AnnouncementView,
} from '../domain/repositories/announcement.repository.port';
import { ApiResponse } from './dto/api-response';

@Injectable({ providedIn: 'root' })
export class AnnouncementRepository implements AnnouncementRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  listActive(): Observable<AnnouncementView[]> {
    return this.http
      .get<ApiResponse<AnnouncementView[]>>(`${this.apiUrl}/announcements/active`)
      .pipe(map((r) => r.data));
  }

  listAll(): Observable<AnnouncementView[]> {
    return this.http
      .get<ApiResponse<AnnouncementView[]>>(`${this.apiUrl}/admin/announcements`)
      .pipe(map((r) => r.data));
  }

  create(payload: { title: string; message: string; severity: AnnouncementSeverity }): Observable<AnnouncementView> {
    return this.http
      .post<ApiResponse<AnnouncementView>>(`${this.apiUrl}/admin/announcements`, payload)
      .pipe(map((r) => r.data));
  }

  deactivate(id: string): Observable<void> {
    return this.http
      .delete<ApiResponse<void>>(`${this.apiUrl}/admin/announcements/${id}`)
      .pipe(map(() => undefined));
  }
}
