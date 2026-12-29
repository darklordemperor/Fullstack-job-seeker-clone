import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import {
  APPLICANT_TAG_NOTE_REPOSITORY,
  CANDIDATE_LINKS_REPOSITORY,
  JOB_TEMPLATE_REPOSITORY,
  SCORECARD_REPOSITORY,
} from '../core/di/repository.tokens';
import { ApplicantTagsPanelComponent } from '../features/employer/applicants/applicant-tags-panel.component';
import { ApplicantLinksBadgesComponent } from '../features/employer/applicants/applicant-links-badges.component';
import { ScorecardSummaryBadgeComponent } from '../features/employer/applicants/scorecard-summary-badge.component';
import { JobTemplatesBarComponent } from '../features/employer/post-job/job-templates-bar.component';
import { CandidateNotePanelComponent } from '../features/job-seeker/my-applications/candidate-note-panel.component';
import { CandidateLinksPanelComponent } from '../features/job-seeker/profile/candidate-links-panel.component';

describe('Round 3-4 UI Panels', () => {
  it('renders ApplicantTagsPanelComponent and loads tags', async () => {
    const repo = {
      listTags: vi.fn().mockReturnValue(of(['TopPick'])),
      addTag: vi.fn().mockReturnValue(of(['TopPick', 'Java'])),
      removeTag: vi.fn().mockReturnValue(of([])),
      getCandidateNote: vi.fn(),
      saveCandidateNote: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [ApplicantTagsPanelComponent],
      providers: [{ provide: APPLICANT_TAG_NOTE_REPOSITORY, useValue: repo }],
    });
    const fixture = TestBed.createComponent(ApplicantTagsPanelComponent);
    fixture.componentRef.setInput('applicationId', 'app-1');
    fixture.detectChanges();
    await new Promise(r => setTimeout(r, 0));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('TopPick');
  });

  it('renders CandidateNotePanelComponent and loads private note', async () => {
    const repo = {
      listTags: vi.fn(),
      addTag: vi.fn(),
      removeTag: vi.fn(),
      getCandidateNote: vi.fn().mockReturnValue(of('Prepare system design')),
      saveCandidateNote: vi.fn().mockReturnValue(of('Updated')),
    };
    TestBed.configureTestingModule({
      imports: [CandidateNotePanelComponent],
      providers: [{ provide: APPLICANT_TAG_NOTE_REPOSITORY, useValue: repo }],
    });
    const fixture = TestBed.createComponent(CandidateNotePanelComponent);
    fixture.componentRef.setInput('applicationId', 'app-1');
    fixture.detectChanges();
    await new Promise(r => setTimeout(r, 0));
    fixture.detectChanges();
    expect(repo.getCandidateNote).toHaveBeenCalledWith('app-1');
  });

  it('renders ScorecardSummaryBadgeComponent with aggregated averages', async () => {
    const repo = {
      get: vi.fn(),
      save: vi.fn(),
      history: vi.fn(),
      applicationSummary: vi.fn().mockReturnValue(of({
        applicationId: 'app-1',
        totalScorecards: 2,
        finalizedCount: 1,
        avgTechnicalSkills: 4.5,
        avgCommunication: 4.0,
        avgProblemSolving: 5.0,
        avgOverall: 4.5,
      })),
    };
    TestBed.configureTestingModule({
      imports: [ScorecardSummaryBadgeComponent],
      providers: [{ provide: SCORECARD_REPOSITORY, useValue: repo }],
    });
    const fixture = TestBed.createComponent(ScorecardSummaryBadgeComponent);
    fixture.componentRef.setInput('applicationId', 'app-1');
    fixture.detectChanges();
    await new Promise(r => setTimeout(r, 0));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('4.5 / 5');
  });

  it('renders ApplicantLinksBadgesComponent with Portfolio and GitHub links', async () => {
    const repo = {
      getLinks: vi.fn(),
      saveLinks: vi.fn(),
      getForEmployerApplication: vi.fn().mockReturnValue(of({
        portfolioUrl: 'https://me.dev',
        githubUrl: 'https://github.com/me',
        linkedinUrl: null,
        updatedAt: null,
      })),
    };
    TestBed.configureTestingModule({
      imports: [ApplicantLinksBadgesComponent],
      providers: [{ provide: CANDIDATE_LINKS_REPOSITORY, useValue: repo }],
    });
    const fixture = TestBed.createComponent(ApplicantLinksBadgesComponent);
    fixture.componentRef.setInput('applicationId', 'app-1');
    fixture.detectChanges();
    await new Promise(r => setTimeout(r, 0));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Portfolio');
    expect(fixture.nativeElement.textContent).toContain('GitHub');
  });

  it('renders CandidateLinksPanelComponent and loads existing links', async () => {
    const repo = {
      getLinks: vi.fn().mockReturnValue(of({
        portfolioUrl: 'https://ada.dev',
        githubUrl: null,
        linkedinUrl: null,
        updatedAt: null,
      })),
      saveLinks: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [CandidateLinksPanelComponent],
      providers: [{ provide: CANDIDATE_LINKS_REPOSITORY, useValue: repo }],
    });
    const fixture = TestBed.createComponent(CandidateLinksPanelComponent);
    fixture.detectChanges();
    await new Promise(r => setTimeout(r, 0));
    fixture.detectChanges();
    expect(repo.getLinks).toHaveBeenCalled();
  });

  it('renders JobTemplatesBarComponent and lists templates', async () => {
    const repo = {
      listTemplates: vi.fn().mockReturnValue(of([
        { id: 't-1', employerId: 'e-1', name: 'Backend Std', title: 'Java Dev', description: 'Build APIs', location: 'Bangkok', salaryMin: null, salaryMax: null, salaryCurrency: 'THB', employmentType: null, workMode: null, createdAt: '2026-12-29T00:00:00Z' },
      ])),
      createTemplate: vi.fn(),
      deleteTemplate: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [JobTemplatesBarComponent],
      providers: [{ provide: JOB_TEMPLATE_REPOSITORY, useValue: repo }],
    });
    const fixture = TestBed.createComponent(JobTemplatesBarComponent);
    fixture.componentRef.setInput('currentDraft', { title: 'Dev', description: 'Desc' });
    fixture.detectChanges();
    await new Promise(r => setTimeout(r, 0));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Backend Std');
  });
});
