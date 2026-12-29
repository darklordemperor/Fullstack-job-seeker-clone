import type { Observable } from 'rxjs';
import { EmployerTeamMember, EmployerTeamRole } from '../employer-team.model';
import { Job } from '../job.model';

export interface EmployerTeamRepositoryPort {
  listMembers(): Observable<EmployerTeamMember[]>;
  myPendingInvitations?(): Observable<EmployerTeamMember[]>;
  myWorkspaces?(): Observable<EmployerTeamMember[]>;
  workspaceJobs?(ownerEmployerId: string): Observable<Job[]>;
  inviteMember(email: string, role: Exclude<EmployerTeamRole, 'OWNER'>): Observable<EmployerTeamMember>;
  updateRole(memberId: string, role: Exclude<EmployerTeamRole, 'OWNER'>): Observable<EmployerTeamMember>;
  revokeMember(memberId: string): Observable<EmployerTeamMember>;
  acceptInvitation(memberId: string): Observable<EmployerTeamMember>;
}
