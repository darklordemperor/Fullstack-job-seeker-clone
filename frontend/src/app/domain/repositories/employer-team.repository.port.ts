import type { Observable } from 'rxjs';
import { EmployerTeamMember, EmployerTeamRole } from '../employer-team.model';

export interface EmployerTeamRepositoryPort {
  listMembers(): Observable<EmployerTeamMember[]>;
  myPendingInvitations?(): Observable<EmployerTeamMember[]>;
  inviteMember(email: string, role: Exclude<EmployerTeamRole, 'OWNER'>): Observable<EmployerTeamMember>;
  updateRole(memberId: string, role: Exclude<EmployerTeamRole, 'OWNER'>): Observable<EmployerTeamMember>;
  revokeMember(memberId: string): Observable<EmployerTeamMember>;
  acceptInvitation(memberId: string): Observable<EmployerTeamMember>;
}
