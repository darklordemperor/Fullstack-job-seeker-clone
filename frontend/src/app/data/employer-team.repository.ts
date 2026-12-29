import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { EmployerTeamMember, EmployerTeamRole } from '../domain/employer-team.model';
import { Job } from '../domain/job.model';
import { EmployerTeamRepositoryPort } from '../domain/repositories/employer-team.repository.port';
import { ApiResponse } from './dto/api-response';

@Injectable({ providedIn: 'root' })
export class EmployerTeamRepository implements EmployerTeamRepositoryPort {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/employer/team`;

  listMembers(): Observable<EmployerTeamMember[]> {
    return this.http.get<ApiResponse<EmployerTeamMember[]>>(this.api).pipe(map(r => r.data));
  }

  myPendingInvitations(): Observable<EmployerTeamMember[]> {
    return this.http.get<ApiResponse<EmployerTeamMember[]>>(`${this.api}/my-invitations`).pipe(map(r => r.data));
  }

  myWorkspaces(): Observable<EmployerTeamMember[]> {
    return this.http.get<ApiResponse<EmployerTeamMember[]>>(`${this.api}/workspaces`).pipe(map(r => r.data));
  }

  workspaceJobs(ownerEmployerId: string): Observable<Job[]> {
    return this.http.get<ApiResponse<Job[]>>(`${this.api}/workspaces/${encodeURIComponent(ownerEmployerId)}/jobs`).pipe(map(r => r.data));
  }

  inviteMember(email: string, role: Exclude<EmployerTeamRole, 'OWNER'>): Observable<EmployerTeamMember> {
    return this.http.post<ApiResponse<EmployerTeamMember>>(`${this.api}/invitations`, { email, role }).pipe(map(r => r.data));
  }

  updateRole(memberId: string, role: Exclude<EmployerTeamRole, 'OWNER'>): Observable<EmployerTeamMember> {
    return this.http.patch<ApiResponse<EmployerTeamMember>>(`${this.api}/${memberId}/role`, { role }).pipe(map(r => r.data));
  }

  revokeMember(memberId: string): Observable<EmployerTeamMember> {
    return this.http.delete<ApiResponse<EmployerTeamMember>>(`${this.api}/${memberId}`).pipe(map(r => r.data));
  }

  acceptInvitation(memberId: string): Observable<EmployerTeamMember> {
    return this.http.post<ApiResponse<EmployerTeamMember>>(`${this.api}/${memberId}/accept`, {}).pipe(map(r => r.data));
  }
}
