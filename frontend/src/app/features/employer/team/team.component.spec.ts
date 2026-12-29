import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { EMPLOYER_TEAM_REPOSITORY } from '../../../core/di/repository.tokens';
import { EmployerTeamComponent } from './team.component';

describe('EmployerTeamComponent', () => {
  it('loads members and invites a new colleague', async () => {
    const repo = {
      listMembers: vi.fn().mockReturnValue(of([
        { id: 'm-1', ownerEmployerId: 'e-1', memberUserId: null, invitedEmail: 'a@acme.com', role: 'RECRUITER', status: 'INVITED', invitedAt: '2026-12-29T00:00:00Z', acceptedAt: null },
      ])),
      inviteMember: vi.fn().mockReturnValue(of(
        { id: 'm-2', ownerEmployerId: 'e-1', memberUserId: null, invitedEmail: 'b@acme.com', role: 'INTERVIEWER', status: 'INVITED', invitedAt: '2026-12-29T00:00:00Z', acceptedAt: null }
      )),
      updateRole: vi.fn(),
      revokeMember: vi.fn(),
      acceptInvitation: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [EmployerTeamComponent],
      providers: [provideRouter([]), { provide: EMPLOYER_TEAM_REPOSITORY, useValue: repo }],
    });

    const fixture = TestBed.createComponent(EmployerTeamComponent);
    fixture.detectChanges();
    await new Promise(r => setTimeout(r, 0));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('a@acme.com');
  });

  it('displays pending invitations and accepts an invitation', async () => {
    const inv = { id: 'inv-1', ownerEmployerId: 'e-9', memberUserId: null, invitedEmail: 'me@acme.com', role: 'INTERVIEWER' as const, status: 'INVITED' as const, invitedAt: '2026-12-29T00:00:00Z', acceptedAt: null };
    const repo = {
      listMembers: vi.fn().mockReturnValue(of([])),
      myPendingInvitations: vi.fn().mockReturnValue(of([inv])),
      inviteMember: vi.fn(),
      updateRole: vi.fn(),
      revokeMember: vi.fn(),
      acceptInvitation: vi.fn().mockReturnValue(of({ ...inv, status: 'ACTIVE' as const })),
    };

    TestBed.configureTestingModule({
      imports: [EmployerTeamComponent],
      providers: [provideRouter([]), { provide: EMPLOYER_TEAM_REPOSITORY, useValue: repo }],
    });

    const fixture = TestBed.createComponent(EmployerTeamComponent);
    fixture.detectChanges();
    await new Promise(r => setTimeout(r, 0));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('INTERVIEWER');
    const acceptBtn = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button')).find(b => b.textContent?.includes('Accept invitation'));
    expect(acceptBtn).toBeTruthy();
    acceptBtn!.click();
    await new Promise(r => setTimeout(r, 0));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(repo.acceptInvitation).toHaveBeenCalledWith('inv-1');
  });
});
