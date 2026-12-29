import { Component, effect, inject, input, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CANDIDATE_LINKS_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { CandidateLinks } from '../../../domain/profile-completeness.rules';

@Component({
  selector: 'app-applicant-links-badges',
  standalone: true,
  template: `
    @if (links(); as l) {
      @if (l.portfolioUrl || l.githubUrl || l.linkedinUrl) {
        <div class="mt-3 flex flex-wrap gap-2">
          @if (l.portfolioUrl) {
            <a [href]="l.portfolioUrl" target="_blank" rel="noopener noreferrer" class="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-100">
              {{ language.text('Portfolio ↗', 'พอร์ตโฟลิโอ ↗') }}
            </a>
          }
          @if (l.githubUrl) {
            <a [href]="l.githubUrl" target="_blank" rel="noopener noreferrer" class="rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100">
              {{ language.text('GitHub ↗', 'GitHub ↗') }}
            </a>
          }
          @if (l.linkedinUrl) {
            <a [href]="l.linkedinUrl" target="_blank" rel="noopener noreferrer" class="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-900 hover:bg-sky-100">
              {{ language.text('LinkedIn ↗', 'LinkedIn ↗') }}
            </a>
          }
        </div>
      }
    }
  `,
})
export class ApplicantLinksBadgesComponent {
  private readonly repo = inject(CANDIDATE_LINKS_REPOSITORY, { optional: true });
  protected readonly language = inject(LanguageService);
  readonly applicationId = input.required<string>();
  protected readonly links = signal<CandidateLinks | null>(null);

  constructor() {
    effect(() => {
      const id = this.applicationId();
      if (!id || !this.repo?.getForEmployerApplication) {
        this.links.set(null);
        return;
      }
      void firstValueFrom(this.repo.getForEmployerApplication(id))
        .then(res => this.links.set(res))
        .catch(() => this.links.set(null));
    });
  }
}
