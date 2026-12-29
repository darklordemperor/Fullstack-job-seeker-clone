import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { EmployerTeamRepository } from './employer-team.repository';

describe('EmployerTeamRepository', () => {
  let repo: EmployerTeamRepository;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    repo = TestBed.inject(EmployerTeamRepository);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('invites and revokes employer team members', async () => {
    const invitePromise = firstValueFrom(repo.inviteMember('interviewer@acme.com', 'INTERVIEWER'));
    const req = http.expectOne('/api/employer/team/invitations');
    expect(req.request.body).toEqual({ email: 'interviewer@acme.com', role: 'INTERVIEWER' });
    req.flush({ data: { id: 'm-1', invitedEmail: 'interviewer@acme.com', role: 'INTERVIEWER', status: 'INVITED' } });
    expect((await invitePromise).id).toBe('m-1');

    const revokePromise = firstValueFrom(repo.revokeMember('m-1'));
    http.expectOne('/api/employer/team/m-1').flush({ data: { id: 'm-1', status: 'REVOKED' } });
    expect((await revokePromise).status).toBe('REVOKED');
  });
});
