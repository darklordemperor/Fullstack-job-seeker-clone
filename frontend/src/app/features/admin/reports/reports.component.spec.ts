import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { JOB_REPORT_REPOSITORY } from '../../../core/di/repository.tokens';
import { JobReportView } from '../../../domain/repositories/job-report.repository.port';
import { AdminReportsComponent } from './reports.component';

const sampleReport: JobReportView = {
  id: 'rep-1',
  jobId: 'job-1',
  jobTitle: 'Suspicious Listing',
  jobStatus: 'ACTIVE',
  reporterId: 'user-1',
  reporterEmail: 'seeker@example.com',
  reason: 'SCAM',
  details: 'Asks for upfront payment',
  status: 'OPEN',
  resolutionNote: null,
  createdAt: '2026-05-01T10:00:00Z',
  resolvedAt: null,
};

describe('AdminReportsComponent', () => {
  it('loads open reports and resolves with CLOSE_JOB', async () => {
    const repo = {
      submitReport: vi.fn(),
      listReports: vi.fn().mockReturnValue(of([sampleReport])),
      resolveReport: vi.fn().mockReturnValue(of({ ...sampleReport, status: 'RESOLVED_CLOSED' })),
    };

    await TestBed.configureTestingModule({
      imports: [AdminReportsComponent],
      providers: [provideRouter([]), { provide: JOB_REPORT_REPOSITORY, useValue: repo }],
    }).compileComponents();

    const fixture = TestBed.createComponent(AdminReportsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Suspicious Listing');
    expect(fixture.nativeElement.textContent).toContain('SCAM');

    const closeBtn = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b) =>
      (b as HTMLButtonElement).textContent?.includes('Close job'),
    ) as HTMLButtonElement;
    closeBtn.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(repo.resolveReport).toHaveBeenCalledWith('rep-1', 'CLOSE_JOB', '');
  });

  it('shows error banner when loading reports fails', async () => {
    const repo = {
      submitReport: vi.fn(),
      listReports: vi.fn().mockReturnValue(throwError(() => new Error('boom'))),
      resolveReport: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [AdminReportsComponent],
      providers: [provideRouter([]), { provide: JOB_REPORT_REPOSITORY, useValue: repo }],
    }).compileComponents();

    const fixture = TestBed.createComponent(AdminReportsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('Unable to load job reports');
  });
});
