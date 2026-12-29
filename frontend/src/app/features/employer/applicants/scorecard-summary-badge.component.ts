import { Component, effect, inject, input, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SCORECARD_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { ApplicationScorecardSummary } from '../../../domain/repositories/scorecard.repository.port';

@Component({
  selector: 'app-scorecard-summary-badge',
  standalone: true,
  template: `
    @if (summary(); as s) {
      @if (s.totalScorecards > 0) {
        <section class="mt-4 rounded-lg border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-950">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-bold">{{ language.text('Interview scorecard average', 'คะแนนเฉลี่ยการสัมภาษณ์') }}</span>
            <span class="rounded-full bg-indigo-700 px-2.5 py-0.5 font-bold text-white">
              {{ s.avgOverall !== null ? s.avgOverall + ' / 5' : '—' }} ({{ s.finalizedCount }}/{{ s.totalScorecards }})
            </span>
          </div>
          <div class="mt-2 flex flex-wrap gap-3 text-indigo-900">
            <span>{{ language.text('Technical', 'เทคนิค') }}: <strong>{{ s.avgTechnicalSkills ?? '—' }}</strong></span>
            <span>{{ language.text('Communication', 'การสื่อสาร') }}: <strong>{{ s.avgCommunication ?? '—' }}</strong></span>
            <span>{{ language.text('Problem solving', 'การแก้ปัญหา') }}: <strong>{{ s.avgProblemSolving ?? '—' }}</strong></span>
          </div>
        </section>
      }
    }
  `,
})
export class ScorecardSummaryBadgeComponent {
  private readonly repo = inject(SCORECARD_REPOSITORY, { optional: true });
  protected readonly language = inject(LanguageService);
  readonly applicationId = input.required<string>();
  protected readonly summary = signal<ApplicationScorecardSummary | null>(null);

  constructor() {
    effect(() => {
      const id = this.applicationId();
      if (!id || !this.repo?.applicationSummary) {
        this.summary.set(null);
        return;
      }
      void firstValueFrom(this.repo.applicationSummary(id))
        .then(res => this.summary.set(res))
        .catch(() => this.summary.set(null));
    });
  }
}
