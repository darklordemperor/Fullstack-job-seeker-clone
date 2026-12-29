import { SystemMessagePipe } from '../../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { COMPANY_REPOSITORY, EMPLOYER_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { EmployerProfile } from '../../../domain/employer.model';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';

@Component({
  selector: 'app-employer-settings', standalone: true, imports: [SystemMessagePipe,TranslatePipe,FormsModule,SkeletonComponent],
  template: `
    <main class="shell max-w-3xl py-8"><h1 class="text-3xl font-bold">{{ ('Company profile' | t) }}</h1>
      <p class="mt-2 text-sm text-slate-600">{{ ('Help candidates understand the team they could join.' | t) }}</p>
      @if (error()) { <p role="alert" class="mt-5 rounded bg-red-50 p-4 text-red-800">{{ (error() | systemMessage) }} <button class="underline" (click)="load()">{{ ('Retry' | t) }}</button></p> }
      @if (profile(); as company) {
        <form #form="ngForm" class="card-surface mt-6 grid gap-4 p-6" (ngSubmit)="save()">
          <label class="grid gap-2 text-sm font-semibold">{{ ('Company name' | t) }}<input name="companyName" required maxlength="180" class="rounded border p-3" [(ngModel)]="company.companyName"></label>
          <label class="grid gap-2 text-sm font-semibold">{{ ('Website' | t) }}<input name="website" type="url" class="rounded border p-3" [(ngModel)]="company.website"></label>
          <label class="grid gap-2 text-sm font-semibold">{{ ('Location' | t) }}<input name="location" maxlength="180" class="rounded border p-3" [(ngModel)]="company.location"></label>
          <label class="grid gap-2 text-sm font-semibold">{{ ('About the company' | t) }}<textarea name="description" maxlength="10000" class="min-h-32 rounded border p-3" [(ngModel)]="company.description"></textarea></label>
          <button [disabled]="saving() || form.invalid" class="w-fit rounded bg-blue-800 px-6 py-3 font-bold text-white disabled:opacity-50">{{ saving() ? (('Saving…' | t)) : (('Save company profile' | t)) }}</button>
        </form>
        <form class="card-surface mt-6 grid gap-4 p-6" (ngSubmit)="saveHighlights()">
          <div>
            <h2 class="text-lg font-bold">{{ language.text('Company highlights & benefits', 'ข้อมูลไฮไลต์และสวัสดิการบริษัท') }}</h2>
            <p class="mt-1 text-xs text-slate-500">{{ language.text('Displayed publicly on your company profile page.', 'แสดงบนหน้าโปรไฟล์บริษัทสาธารณะเพื่อให้ผู้สมัครรู้จักองค์กรของคุณมากขึ้น') }}</p>
          </div>
          <div class="grid gap-4 sm:grid-cols-3">
            <label class="grid gap-1 text-sm font-semibold">{{ language.text('Industry', 'อุตสาหกรรม') }}
              <input name="industry" maxlength="120" class="rounded border p-2.5 text-sm" [placeholder]="language.text('e.g. FinTech, SaaS', 'เช่น ฟินเทค, ซอฟต์แวร์')" [ngModel]="industry()" (ngModelChange)="industry.set($event)" />
            </label>
            <label class="grid gap-1 text-sm font-semibold">{{ language.text('Company size', 'ขนาดบริษัท') }}
              <input name="companySize" maxlength="60" class="rounded border p-2.5 text-sm" [placeholder]="language.text('e.g. 50-200 employees', 'เช่น 50-200 คน')" [ngModel]="companySize()" (ngModelChange)="companySize.set($event)" />
            </label>
            <label class="grid gap-1 text-sm font-semibold">{{ language.text('Founded year', 'ปีที่ก่อตั้ง') }}
              <input name="foundedYear" type="number" min="1800" max="2100" class="rounded border p-2.5 text-sm" [ngModel]="foundedYear()" (ngModelChange)="foundedYear.set($event ? +$event : null)" />
            </label>
          </div>
          <label class="grid gap-1 text-sm font-semibold">{{ language.text('Benefits (one per line, max 12)', 'สวัสดิการ (บรรทัดละ 1 รายการ สูงสุด 12 รายการ)') }}
            <textarea name="benefitsText" rows="4" class="rounded border p-2.5 text-sm" [placeholder]="language.text('Health insurance\nHybrid work\nAnnual bonus', 'ประกันสุขภาพ\nทำงานแบบไฮบริด\nโบนัสประจำปี')" [ngModel]="benefitsText()" (ngModelChange)="benefitsText.set($event)"></textarea>
          </label>
          <button type="submit" [disabled]="savingHighlights()" class="w-fit rounded bg-slate-800 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">
            {{ savingHighlights() ? language.text('Saving…', 'กำลังบันทึก…') : language.text('Save highlights', 'บันทึกข้อมูลไฮไลต์') }}
          </button>
        </form>
      } @else if (!error()) {
        <p role="status" class="sr-only">{{ ('Loading company profile…' | t) }}</p>
        <section class="card-surface mt-6 grid gap-4 p-6">
          @for (field of [1, 2, 3]; track field) {
            <div class="space-y-2">
              <app-skeleton [height]="16" width="28%" />
              <app-skeleton [height]="44" width="100%" />
            </div>
          }
          <div class="space-y-2">
            <app-skeleton [height]="16" width="34%" />
            <app-skeleton [height]="128" width="100%" />
          </div>
          <app-skeleton [height]="44" width="180px" />
        </section>
      }
    </main>`,
})
export class EmployerSettingsComponent implements OnInit {
  private readonly repo = inject(EMPLOYER_REPOSITORY);
  private readonly companyRepo = inject(COMPANY_REPOSITORY, { optional: true });
  private readonly toast = inject(ToastService);
  protected readonly language = inject(LanguageService);
  protected readonly profile = signal<EmployerProfile | null>(null);
  protected readonly saving = signal(false);
  protected readonly savingHighlights = signal(false);
  protected readonly error = signal('');
  protected readonly industry = signal('');
  protected readonly companySize = signal('');
  protected readonly foundedYear = signal<number | null>(null);
  protected readonly benefitsText = signal('');

  ngOnInit(): void { void this.load(); }
  protected async load(): Promise<void> {
    this.error.set('');
    try {
      this.profile.set(await firstValueFrom(this.repo.profile()));
      if (this.companyRepo?.ownHighlights) {
        const h = await firstValueFrom(this.companyRepo.ownHighlights()).catch(() => null);
        if (h) {
          this.industry.set(h.industry ?? '');
          this.companySize.set(h.companySize ?? '');
          this.foundedYear.set(h.foundedYear ?? null);
          this.benefitsText.set((h.benefits ?? []).join('\n'));
        }
      }
    }
    catch { this.error.set('Unable to load company profile.'); }
  }
  protected async save(): Promise<void> {
    const company = this.profile(); if (!company || this.saving()) return;
    this.saving.set(true);
    try { this.profile.set(await firstValueFrom(this.repo.updateProfile(company))); this.toast.success('Company profile saved'); }
    catch { /* The interceptor reports the error; keep the form for retry. */ }
    finally { this.saving.set(false); }
  }
  protected async saveHighlights(): Promise<void> {
    if (!this.companyRepo?.saveHighlights || this.savingHighlights()) return;
    this.savingHighlights.set(true);
    try {
      const benefits = this.benefitsText().split('\n').map(b => b.trim()).filter(Boolean).slice(0, 12);
      await firstValueFrom(this.companyRepo.saveHighlights({
        industry: this.industry().trim() || null,
        companySize: this.companySize().trim() || null,
        foundedYear: this.foundedYear(),
        benefits,
      }));
      this.toast.success(this.language.text('Company highlights saved.', 'บันทึกข้อมูลไฮไลต์บริษัทแล้ว'));
    } finally {
      this.savingHighlights.set(false);
    }
  }
}
