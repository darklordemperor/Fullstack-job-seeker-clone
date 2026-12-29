import { Component, OnInit, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { CANDIDATE_LINKS_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { CandidateLinks } from '../../../domain/profile-completeness.rules';

@Component({
  selector: 'app-candidate-links-panel',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="mt-8">
      <div class="flex items-center justify-between">
        <h2 class="text-xl font-bold">{{ language.text('Portfolio & professional links', 'ลิงก์ผลงานและโปรไฟล์ออนไลน์') }}</h2>
      </div>
      <form class="card-surface mt-3 grid gap-3 p-5" (ngSubmit)="save()">
        <label class="grid gap-1 text-xs font-semibold text-slate-700">
          {{ language.text('Portfolio website', 'เว็บไซต์ผลงาน (Portfolio)') }}
          <input type="url" name="portfolioUrl" class="rounded border border-slate-300 px-3 py-2 text-sm" [placeholder]="language.text('https://your-portfolio.dev', 'https://your-portfolio.dev')" [ngModel]="portfolioUrl()" (ngModelChange)="portfolioUrl.set($event)" />
        </label>
        <label class="grid gap-1 text-xs font-semibold text-slate-700">
          {{ language.text('GitHub profile', 'โปรไฟล์ GitHub') }}
          <input type="url" name="githubUrl" class="rounded border border-slate-300 px-3 py-2 text-sm" [placeholder]="language.text('https://github.com/username', 'https://github.com/username')" [ngModel]="githubUrl()" (ngModelChange)="githubUrl.set($event)" />
        </label>
        <label class="grid gap-1 text-xs font-semibold text-slate-700">
          {{ language.text('LinkedIn profile', 'โปรไฟล์ LinkedIn') }}
          <input type="url" name="linkedinUrl" class="rounded border border-slate-300 px-3 py-2 text-sm" [placeholder]="language.text('https://linkedin.com/in/username', 'https://linkedin.com/in/username')" [ngModel]="linkedinUrl()" (ngModelChange)="linkedinUrl.set($event)" />
        </label>
        @if (error()) { <p role="alert" class="text-xs text-red-700">{{ error() }}</p> }
        @if (saved()) { <p role="status" class="text-xs text-emerald-700">{{ language.text('Links saved.', 'บันทึกลิงก์เรียบร้อยแล้ว') }}</p> }
        <div class="flex justify-end">
          <button type="submit" class="rounded-md bg-[#174ea6] px-4 py-2 text-xs font-bold text-white disabled:opacity-50" [disabled]="saving()">
            {{ language.text('Save links', 'บันทึกลิงก์') }}
          </button>
        </div>
      </form>
    </section>
  `,
})
export class CandidateLinksPanelComponent implements OnInit {
  private readonly repo = inject(CANDIDATE_LINKS_REPOSITORY, { optional: true });
  protected readonly language = inject(LanguageService);
  readonly linksChanged = output<CandidateLinks>();

  protected readonly portfolioUrl = signal('');
  protected readonly githubUrl = signal('');
  protected readonly linkedinUrl = signal('');
  protected readonly saving = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal('');

  ngOnInit(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    if (!this.repo) return;
    try {
      const data = await firstValueFrom(this.repo.getLinks());
      this.portfolioUrl.set(data.portfolioUrl ?? '');
      this.githubUrl.set(data.githubUrl ?? '');
      this.linkedinUrl.set(data.linkedinUrl ?? '');
      this.linksChanged.emit(data);
    } catch {
      // keep empty form on transient error
    }
  }

  protected async save(): Promise<void> {
    if (!this.repo || this.saving()) return;
    this.saving.set(true);
    this.saved.set(false);
    this.error.set('');
    try {
      const updated = await firstValueFrom(this.repo.saveLinks({
        portfolioUrl: this.portfolioUrl().trim() || null,
        githubUrl: this.githubUrl().trim() || null,
        linkedinUrl: this.linkedinUrl().trim() || null,
      }));
      this.saved.set(true);
      this.linksChanged.emit(updated);
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : this.language.text('Unable to save links.', 'ไม่สามารถบันทึกลิงก์ได้'));
    } finally {
      this.saving.set(false);
    }
  }
}
