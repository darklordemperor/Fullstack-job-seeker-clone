import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { SCREENING_REPOSITORY } from '../../../core/di/repository.tokens';
import { EmployerScreeningAnswersComponent } from './employer-screening-answers.component';

describe('EmployerScreeningAnswersComponent', () => {
  it('renders submitted screening answers and knockout badge', async () => {
    const repo = {
      publicQuestions: vi.fn(),
      saveQuestions: vi.fn(),
      submitAnswers: vi.fn(),
      candidateAnswers: vi.fn(),
      employerAnswers: vi.fn().mockReturnValue(of([
        { id: 'a-1', applicationId: 'app-1', questionId: 'q-1', promptSnapshot: 'Work permit?', answer: 'NO', matchedKnockout: true, createdAt: '2026-12-29T00:00:00Z' },
      ])),
    };
    TestBed.configureTestingModule({
      imports: [EmployerScreeningAnswersComponent],
      providers: [{ provide: SCREENING_REPOSITORY, useValue: repo }],
    });
    const fixture = TestBed.createComponent(EmployerScreeningAnswersComponent);
    fixture.componentRef.setInput('applicationId', 'app-1');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Work permit?');
    expect(fixture.nativeElement.textContent).toContain('Knockout');
  });
});
