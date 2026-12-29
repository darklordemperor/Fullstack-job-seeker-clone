import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { EMPLOYER_TEAM_REPOSITORY } from '../../../core/di/repository.tokens';
import { EmployerTeamMember, EmployerTeamRole } from '../../../domain/employer-team.model';
import { Job } from '../../../domain/job.model';

interface TeamState {
  members: EmployerTeamMember[];
  invitations: EmployerTeamMember[];
  workspaces: EmployerTeamMember[];
  activeWorkspaceId: string | null;
  workspaceJobs: Job[];
  loading: boolean;
  saving: boolean;
  error: string;
  notice: string;
}

export const EmployerTeamStore = signalStore(
  withState<TeamState>({
    members: [],
    invitations: [],
    workspaces: [],
    activeWorkspaceId: null,
    workspaceJobs: [],
    loading: false,
    saving: false,
    error: '',
    notice: '',
  }),
  withMethods((store, repo = inject(EMPLOYER_TEAM_REPOSITORY)) => ({
    async load(): Promise<void> {
      patchState(store, { loading: true, error: '' });
      try {
        const [members, invitations, workspaces] = await Promise.all([
          firstValueFrom(repo.listMembers()),
          repo.myPendingInvitations ? firstValueFrom(repo.myPendingInvitations()).catch(() => []) : Promise.resolve([]),
          repo.myWorkspaces ? firstValueFrom(repo.myWorkspaces()).catch(() => []) : Promise.resolve([]),
        ]);
        patchState(store, { members, invitations, workspaces });
      } catch (err) {
        patchState(store, { error: err instanceof Error ? err.message : 'Unable to load team members.' });
      } finally {
        patchState(store, { loading: false });
      }
    },
    async selectWorkspace(ownerEmployerId: string): Promise<void> {
      if (!repo.workspaceJobs) return;
      patchState(store, { activeWorkspaceId: ownerEmployerId, error: '' });
      try {
        const jobs = await firstValueFrom(repo.workspaceJobs(ownerEmployerId));
        patchState(store, { workspaceJobs: jobs });
      } catch (err) {
        patchState(store, { error: err instanceof Error ? err.message : 'Unable to load shared workspace jobs.' });
      }
    },
    async accept(memberId: string): Promise<void> {
      if (store.saving()) return;
      patchState(store, { saving: true, error: '', notice: '' });
      try {
        await firstValueFrom(repo.acceptInvitation(memberId));
        patchState(store, {
          invitations: store.invitations().filter(inv => inv.id !== memberId),
          notice: 'Invitation accepted.',
        });
      } catch (err) {
        patchState(store, { error: err instanceof Error ? err.message : 'Unable to accept invitation.' });
      } finally {
        patchState(store, { saving: false });
      }
    },
    async invite(email: string, role: Exclude<EmployerTeamRole, 'OWNER'>): Promise<boolean> {
      if (!email.trim() || store.saving()) return false;
      patchState(store, { saving: true, error: '', notice: '' });
      try {
        const created = await firstValueFrom(repo.inviteMember(email.trim(), role));
        patchState(store, { members: [created, ...store.members().filter(m => m.id !== created.id)], notice: 'Invitation sent.' });
        return true;
      } catch (err) {
        patchState(store, { error: err instanceof Error ? err.message : 'Unable to invite team member.' });
        return false;
      } finally {
        patchState(store, { saving: false });
      }
    },
    async updateRole(memberId: string, role: Exclude<EmployerTeamRole, 'OWNER'>): Promise<void> {
      if (store.saving()) return;
      patchState(store, { saving: true, error: '', notice: '' });
      try {
        const updated = await firstValueFrom(repo.updateRole(memberId, role));
        patchState(store, { members: store.members().map(m => (m.id === memberId ? updated : m)), notice: 'Role updated.' });
      } catch (err) {
        patchState(store, { error: err instanceof Error ? err.message : 'Unable to update role.' });
      } finally {
        patchState(store, { saving: false });
      }
    },
    async revoke(memberId: string): Promise<void> {
      if (store.saving()) return;
      patchState(store, { saving: true, error: '', notice: '' });
      try {
        const updated = await firstValueFrom(repo.revokeMember(memberId));
        patchState(store, { members: store.members().map(m => (m.id === memberId ? updated : m)), notice: 'Access revoked.' });
      } catch (err) {
        patchState(store, { error: err instanceof Error ? err.message : 'Unable to revoke member.' });
      } finally {
        patchState(store, { saving: false });
      }
    },
  }))
);
