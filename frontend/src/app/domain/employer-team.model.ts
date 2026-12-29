export type EmployerTeamRole = 'OWNER' | 'RECRUITER' | 'INTERVIEWER';
export type EmployerTeamStatus = 'INVITED' | 'ACTIVE' | 'REVOKED';

export interface EmployerTeamMember {
  id: string;
  ownerEmployerId: string;
  memberUserId: string | null;
  invitedEmail: string;
  role: EmployerTeamRole;
  status: EmployerTeamStatus;
  invitedAt: string;
  acceptedAt: string | null;
}
