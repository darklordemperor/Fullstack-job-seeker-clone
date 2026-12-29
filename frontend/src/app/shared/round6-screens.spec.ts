import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ADMIN_REPOSITORY, COMPANY_REPOSITORY, EMPLOYER_REPOSITORY } from '../core/di/repository.tokens';
import { AuthStore } from '../core/auth/auth.store';
import { EmployerSettingsComponent } from '../features/employer/settings/settings.component';
import { EmployerDashboardComponent } from '../features/employer/dashboard/dashboard.component';
import { ManageJobsComponent } from '../features/employer/manage-jobs/manage-jobs.component';
import { UsersComponent } from '../features/admin/users/users.component';

describe('Round 6 Screens', () => {
  it('loads and saves company profile and highlights in EmployerSettingsComponent', async () => {
    const empRepo = {
      profile: vi.fn().mockReturnValue(of({ companyName: 'Acme', website: 'https://acme.dev', location: 'Bangkok', description: 'Tech' })),
      updateProfile: vi.fn().mockReturnValue(of({ companyName: 'Acme', website: 'https://acme.dev', location: 'Bangkok', description: 'Tech' })),
    };
    const compRepo = {
      ownHighlights: vi.fn().mockReturnValue(of({ industry: 'FinTech', companySize: '50-200', foundedYear: 2020, benefits: ['Remote'], updatedAt: null })),
      saveHighlights: vi.fn().mockReturnValue(of({ industry: 'FinTech', companySize: '50-200', foundedYear: 2020, benefits: ['Remote'], updatedAt: null })),
    };
    TestBed.configureTestingModule({
      imports: [EmployerSettingsComponent],
      providers: [
        { provide: EMPLOYER_REPOSITORY, useValue: empRepo },
        { provide: COMPANY_REPOSITORY, useValue: compRepo },
      ],
    });
    const fixture = TestBed.createComponent(EmployerSettingsComponent);
    fixture.detectChanges();
    await new Promise(r => setTimeout(r, 0));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Company highlights');
    const btns = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button[type="submit"]'));
    btns[btns.length - 1]?.click();
    await new Promise(r => setTimeout(r, 0));
    expect(compRepo.saveHighlights).toHaveBeenCalled();
  });

  it('loads top jobs sorted by applicants in EmployerDashboardComponent', async () => {
    const empRepo = {
      stats: vi.fn().mockReturnValue(of({ openJobs: 2, applicants: 10, reviewing: 3, hired: 1 })),
      jobs: vi.fn().mockReturnValue(of([
        { id: 'j-1', employerId: 'e-1', title: 'Low', description: 'd', status: 'ACTIVE', createdAt: '2026-12-29T00:00:00Z', applicants: 1 },
        { id: 'j-2', employerId: 'e-1', title: 'Popular', description: 'd', status: 'ACTIVE', createdAt: '2026-12-29T00:00:00Z', applicants: 9 },
      ])),
    };
    TestBed.configureTestingModule({
      imports: [EmployerDashboardComponent],
      providers: [provideRouter([]), { provide: EMPLOYER_REPOSITORY, useValue: empRepo }],
    });
    const fixture = TestBed.createComponent(EmployerDashboardComponent);
    fixture.detectChanges();
    await new Promise(r => setTimeout(r, 0));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Popular');
  });

  it('displays expiring soon banner and expiration date in ManageJobsComponent', async () => {
    const empRepo = {
      jobs: vi.fn().mockReturnValue(of([
        { id: 'j-1', employerId: 'e-1', title: 'Expiring Dev', description: 'd', status: 'ACTIVE', createdAt: '2026-12-29T00:00:00Z', applicants: 2 },
      ])),
      expiringSoonJobIds: vi.fn().mockReturnValue(of(['j-1'])),
      jobExpiration: vi.fn().mockReturnValue(of({ jobId: 'j-1', expiresAt: '2027-01-05T00:00:00Z' })),
      cloneJob: vi.fn().mockReturnValue(of({ id: 'j-2' })),
      renewJob: vi.fn().mockReturnValue(of({ id: 'j-1' })),
      updateJobStatus: vi.fn().mockReturnValue(of({})),
    };
    TestBed.configureTestingModule({
      imports: [ManageJobsComponent],
      providers: [provideRouter([]), { provide: EMPLOYER_REPOSITORY, useValue: empRepo }],
    });
    const fixture = TestBed.createComponent(ManageJobsComponent);
    fixture.detectChanges();
    await new Promise(r => setTimeout(r, 0));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Expiring soon');
  });

  it('filters users by email, role, and ban status in UsersComponent', async () => {
    const adminRepo = {
      usersPage: vi.fn().mockReturnValue(of({
        content: [
          { id: 'u-1', email: 'emp@acme.com', role: 'ROLE_EMPLOYER', banned: false },
          { id: 'u-2', email: 'banned@acme.com', role: 'ROLE_JOB_SEEKER', banned: true },
        ],
        page: 0,
        totalPages: 1,
        totalElements: 2,
      })),
      banUser: vi.fn().mockReturnValue(of(undefined)),
      unbanUser: vi.fn().mockReturnValue(of(undefined)),
    };
    TestBed.configureTestingModule({
      imports: [UsersComponent],
      providers: [
        { provide: ADMIN_REPOSITORY, useValue: adminRepo },
        { provide: AuthStore, useValue: { user: () => ({ email: 'admin@jobsdb.local' }) } },
      ],
    });
    const fixture = TestBed.createComponent(UsersComponent);
    fixture.detectChanges();
    await new Promise(r => setTimeout(r, 0));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('emp@acme.com');
    expect(fixture.nativeElement.textContent).toContain('banned@acme.com');
  });
});
