import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Meta, Title } from '@angular/platform-browser';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, firstValueFrom, map, of, startWith, switchMap, Subject } from 'rxjs';
import { JOB_REPORT_REPOSITORY, JOB_REPOSITORY, JOB_SEEKER_REPOSITORY } from '../../../core/di/repository.tokens';
import { SessionService } from '../../../core/auth/session.service';
import { JobReportReason } from '../../../domain/repositories/job-report.repository.port';
import { SalaryInsights, SimilarJobSummary } from '../../../domain/repositories/job.repository.port';
import { LocaleNumberPipe } from '../../../core/i18n/locale-number.pipe';
import { Job } from '../../../domain/job.model';
import { SalaryRangePipe } from '../../../shared/pipes/salary-range.pipe';
import { JobActionsComponent } from '../job-actions.component';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { RecentlyViewedJobsService } from '../../../core/jobs/recently-viewed-jobs.service';
import { jobAttributeLabel } from '../../../shared/ui/job-arrangement-fields.component';

interface DetailState { job: Job | null; loading: boolean; error: string }
@Component({
  selector: 'app-job-detail', standalone: true, imports: [TranslatePipe, FormsModule, LocaleNumberPipe, SalaryRangePipe, JobActionsComponent, RouterLink, SkeletonComponent],
  template: `
    <main class="shell max-w-3xl py-8">
      <a routerLink="/jobs" class="text-sm font-semibold text-blue-800">{{ ('← Browse jobs' | t) }}</a>
      @if (state().loading) {
        <p role="status" class="sr-only">{{ ('Loading job…' | t) }}</p>
        <div aria-hidden="true" class="card-surface mt-6 overflow-hidden">
          <div class="bg-blue-50/70 p-7 space-y-3">
            <app-skeleton [height]="16" width="32%" />
            <app-skeleton [height]="32" width="72%" />
            <app-skeleton [height]="16" width="40%" />
            <app-skeleton [height]="16" width="48%" />
            <app-skeleton [height]="16" width="35%" />
          </div>
          <div class="p-7 space-y-4">
            <div class="flex flex-wrap gap-3">
              <app-skeleton [height]="44" width="136px" rounded="lg" />
              <app-skeleton [height]="44" width="116px" rounded="lg" />
            </div>
            <div class="pt-4 space-y-3">
              <app-skeleton [height]="22" width="190px" />
              <app-skeleton [height]="14" width="100%" />
              <app-skeleton [height]="14" width="96%" />
              <app-skeleton [height]="14" width="92%" />
              <app-skeleton [height]="14" width="80%" />
            </div>
          </div>
        </div>
      }
      @else if (state().error) {
        <section class="card-surface mt-6 p-8" role="alert"><h1 class="text-xl font-bold">{{ (state().error | t) }}</h1>
          <button class="mt-5 rounded border px-5 py-2" (click)="retry.next()">{{ ('Try again' | t) }}</button></section>
      } @else if (state().job; as job) {
        <article class="card-surface mt-6 overflow-hidden">
          <header class="bg-blue-50 p-7"><p class="font-semibold text-blue-800"><a [routerLink]="['/companies',job.employerId]" class="underline">{{ job.companyName }}</a></p>
            <h1 class="mt-3 text-3xl font-bold">{{ job.title }}</h1><p class="mt-3 text-sm text-slate-600">{{ job.location }}</p>
            <p class="mt-2 text-sm text-slate-600">{{ label(job.employmentType) }} · {{ label(job.workMode) }}</p>
            <p class="mt-2 text-sm font-semibold">{{ { min: job.salaryMin, max: job.salaryMax, currency: job.salaryCurrency ?? 'THB' } | salaryRange }}</p></header>
          <section class="p-7">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <app-job-actions [jobId]="job.id" />
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" class="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50" (click)="copyLink()">
                  {{ copied() ? language.text('Link copied!', 'คัดลอกลิงก์แล้ว!') : language.text('Copy link', 'คัดลอกลิงก์') }}
                </button>
                <button type="button" class="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50" (click)="printPage()">
                  {{ language.text('Print', 'พิมพ์') }}
                </button>
                @if (isSignedIn()) {
                  <button type="button" class="rounded-lg border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50" (click)="toggleReportForm()">
                    {{ language.text('Report job', 'รายงานงานนี้') }}
                  </button>
                }
              </div>
            </div>
            @if (reportOpen()) {
              <div class="mt-4 rounded-lg border border-red-200 bg-red-50/60 p-4 space-y-3">
                <p class="text-sm font-bold text-red-900">{{ language.text('Report this job listing', 'แจ้งรายงานประกาศงานไม่เหมาะสม') }}</p>
                <div class="grid gap-3 sm:grid-cols-2">
                  <select class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" [ngModel]="reportReason()" (ngModelChange)="reportReason.set($event)">
                    <option value="SPAM">{{ language.text('Spam or duplicate', 'สแปมหรือประกาศซ้ำ') }}</option>
                    <option value="SCAM">{{ language.text('Suspected scam', 'ต้องสงสัยว่าหลอกลวง') }}</option>
                    <option value="INACCURATE">{{ language.text('Inaccurate details', 'ข้อมูลไม่ถูกต้อง') }}</option>
                    <option value="OFFENSIVE">{{ language.text('Offensive content', 'เนื้อหาไม่เหมาะสม') }}</option>
                    <option value="OTHER">{{ language.text('Other', 'อื่นๆ') }}</option>
                  </select>
                  <input type="text" class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" [placeholder]="language.text('Additional details (optional)', 'รายละเอียดเพิ่มเติม (ไม่บังคับ)')" [ngModel]="reportDetails()" (ngModelChange)="reportDetails.set($event)" />
                </div>
                <div class="flex items-center gap-3">
                  <button type="button" class="rounded-md bg-red-700 px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50" [disabled]="reportSubmitting()" (click)="submitReport(job.id)">
                    {{ language.text('Submit report', 'ส่งรายงาน') }}
                  </button>
                  <button type="button" class="text-xs font-semibold text-slate-600 underline" (click)="reportOpen.set(false)">
                    {{ language.text('Cancel', 'ยกเลิก') }}
                  </button>
                </div>
              </div>
            }
            @if (reportMessage()) {
              <p role="status" class="mt-3 text-xs font-semibold text-emerald-700">{{ reportMessage() }}</p>
            }
            @if (reportError()) {
              <p role="alert" class="mt-3 text-xs font-semibold text-red-700">{{ reportError() }}</p>
            }
            <h2 class="mt-8 text-lg font-bold">{{ ('About this opportunity' | t) }}</h2>
            <p class="mt-4 whitespace-pre-line text-sm leading-7 text-slate-700">{{ job.description }}</p>
            @if (skillMatch(); as match) {
              <section class="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/50 p-5" [attr.aria-label]="language.text('Skill match breakdown', 'การเทียบทักษะของคุณกับงานนี้')">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h2 class="text-sm font-bold text-emerald-950">{{ language.text('Your profile skill match', 'ความเข้ากันของทักษะในโปรไฟล์คุณ') }}</h2>
                  <span class="rounded-full bg-emerald-700 px-3 py-0.5 text-xs font-bold text-white">{{ match.matched.length }} / {{ match.total }}</span>
                </div>
                @if (match.matched.length) {
                  <div class="mt-3 flex flex-wrap gap-2">
                    @for (skill of match.matched; track skill) {
                      <span class="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900">✓ {{ skill }}</span>
                    }
                  </div>
                } @else {
                  <p class="mt-2 text-xs text-slate-600">{{ language.text('None of your listed profile skills appear verbatim in this job description yet.', 'ยังไม่พบชื่อทักษะจากโปรไฟล์ของคุณในรายละเอียดงานนี้โดยตรง') }}</p>
                }
                <a routerLink="/job-seeker/profile" class="mt-3 inline-block text-xs font-semibold text-blue-800 underline">
                  {{ language.text('Update my skills →', 'อัปเดตทักษะในโปรไฟล์ →') }}
                </a>
              </section>
            }
            @if (salaryInsights(); as insight) {
              @if (insight.sampleSize > 0 && insight.marketAverage !== null) {
                <section class="mt-8 rounded-xl border border-blue-100 bg-blue-50/50 p-5" [attr.aria-label]="language.text('Market salary benchmark', 'เปรียบเทียบเงินเดือนตลาด')">
                  <div class="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 class="text-base font-bold text-slate-900">{{ language.text('Market salary insights', 'ข้อมูลเปรียบเทียบเงินเดือนตลาด') }}</h2>
                    <span class="text-xs text-slate-500">
                      {{ insight.locationScope === 'ALL' ? language.text('All locations', 'ทุกพื้นที่') : insight.locationScope }} ·
                      {{ insight.sampleSize | localNumber }} {{ language.text('active jobs', 'งานที่เปิดรับ') }}
                    </span>
                  </div>
                  <div class="mt-4 grid gap-3 sm:grid-cols-3 text-sm">
                    <div class="rounded-lg bg-white p-3">
                      <p class="text-xs text-slate-500">{{ language.text('Market low', 'ต่ำสุดในตลาด') }}</p>
                      <p class="mt-1 font-bold text-slate-900">{{ insight.currency }} {{ (insight.marketMin ?? 0) | localNumber }}</p>
                    </div>
                    <div class="rounded-lg bg-white p-3 ring-1 ring-blue-200">
                      <p class="text-xs text-blue-700 font-semibold">{{ language.text('Market average', 'ค่าเฉลี่ยตลาด') }}</p>
                      <p class="mt-1 font-bold text-blue-900">{{ insight.currency }} {{ insight.marketAverage | localNumber }}</p>
                    </div>
                    <div class="rounded-lg bg-white p-3">
                      <p class="text-xs text-slate-500">{{ language.text('Market high', 'สูงสุดในตลาด') }}</p>
                      <p class="mt-1 font-bold text-slate-900">{{ insight.currency }} {{ (insight.marketMax ?? 0) | localNumber }}</p>
                    </div>
                  </div>
                </section>
              }
            }
          </section>
        </article>
        @if (similarJobs().length > 0) {
          <section class="mt-8" [attr.aria-label]="language.text('Similar jobs', 'งานที่ใกล้เคียงกัน')">
            <h2 class="text-lg font-bold text-slate-900">{{ language.text('Similar jobs you may like', 'งานที่ใกล้เคียงกันที่คุณอาจสนใจ') }}</h2>
            <div class="mt-4 grid gap-4 sm:grid-cols-2">
              @for (sim of similarJobs(); track sim.id) {
                <a [routerLink]="['/jobs', sim.id]" class="card-surface block p-5 transition hover:border-blue-600 hover:shadow-md">
                  <p class="text-xs font-semibold text-blue-800">{{ sim.companyName }}</p>
                  <h3 class="mt-1 font-bold text-slate-900">{{ sim.title }}</h3>
                  <p class="mt-1 text-xs text-slate-600">{{ sim.location }} · {{ label(sim.employmentType) }} · {{ label(sim.workMode) }}</p>
                  <p class="mt-2 text-xs font-semibold text-slate-800">{{ { min: sim.salaryMin, max: sim.salaryMax, currency: sim.salaryCurrency ?? 'THB' } | salaryRange }}</p>
                </a>
              }
            </div>
          </section>
        }
      }
    </main>`,
})
export class JobDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly jobs = inject(JOB_REPOSITORY);
  private readonly jobReports = inject(JOB_REPORT_REPOSITORY, { optional: true });
  private readonly seekerRepo = inject(JOB_SEEKER_REPOSITORY, { optional: true });
  private readonly session = inject(SessionService, { optional: true });
  protected readonly language=inject(LanguageService);
  private readonly recentJobs = inject(RecentlyViewedJobsService);
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly copied = signal(false);
  protected readonly reportOpen = signal(false);
  protected readonly reportReason = signal<JobReportReason>('SPAM');
  protected readonly reportDetails = signal('');
  protected readonly reportSubmitting = signal(false);
  protected readonly reportMessage = signal('');
  protected readonly reportError = signal('');
  protected readonly salaryInsights = signal<SalaryInsights | null>(null);
  protected readonly similarJobs = signal<SimilarJobSummary[]>([]);
  protected readonly skillMatch = signal<{ matched: string[]; total: number } | null>(null);
  protected label(value:string|null|undefined):string{return jobAttributeLabel(value,this.language);}
  protected readonly retry = new Subject<void>();
  protected readonly state = toSignal(this.route.paramMap.pipe(
    switchMap(params => this.retry.pipe(startWith(undefined), switchMap(() => this.jobs.findById(params.get('id') ?? '').pipe(
      map(job => ({ job, loading: false, error: '' })),
      catchError((error: HttpErrorResponse) => of({ job: null, loading: false, error: error.status === 404 ? 'This job is no longer available' : 'Unable to load this job' })),
      startWith({ job: null, loading: true, error: '' } as DetailState),
    )))),
  ), { initialValue: { job: null, loading: true, error: '' } as DetailState });

  constructor() {
    effect(() => {
      const job = this.state().job;
      if (!job) return;
      const fullTitle = `${job.title} — ${job.companyName ?? 'JobsDB'}`;
      const snippet = (job.description ?? '').slice(0, 160);
      this.titleService.setTitle(fullTitle);
      this.metaService.updateTag({ name: 'description', content: snippet });
      this.metaService.updateTag({ property: 'og:title', content: fullTitle });
      this.metaService.updateTag({ property: 'og:description', content: snippet });
      this.metaService.updateTag({ property: 'og:type', content: 'website' });
      this.metaService.updateTag({ name: 'twitter:card', content: 'summary' });
      this.metaService.updateTag({ name: 'twitter:title', content: fullTitle });
      this.metaService.updateTag({ name: 'twitter:description', content: snippet });
      this.recentJobs.record({ id: job.id, title: job.title, companyName: job.companyName ?? '', location: job.location ?? '' });
      this.setJsonLd(job);
      void this.loadSalaryInsights(job.id);
      void this.loadSimilarJobs(job.id);
      void this.loadSkillMatch(job);
    });
    this.destroyRef.onDestroy(() => {
      this.doc.getElementById('job-posting-jsonld')?.remove();
    });
  }

  private setJsonLd(job: Job): void {
    const ld: Record<string, unknown> = {
      '@context': 'https://schema.org/',
      '@type': 'JobPosting',
      title: job.title,
      description: job.description,
      datePosted: job.createdAt,
      hiringOrganization: { '@type': 'Organization', name: job.companyName ?? 'Employer' },
      jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: job.location ?? '' } },
    };
    if (job.employmentType) ld['employmentType'] = job.employmentType;
    if (job.salaryMin != null || job.salaryMax != null) {
      ld['baseSalary'] = {
        '@type': 'MonetaryAmount',
        currency: job.salaryCurrency ?? 'THB',
        value: { '@type': 'QuantitativeValue', minValue: job.salaryMin ?? undefined, maxValue: job.salaryMax ?? undefined, unitText: 'MONTH' },
      };
    }
    let script = this.doc.getElementById('job-posting-jsonld') as HTMLScriptElement | null;
    if (!script) {
      script = this.doc.createElement('script');
      script.id = 'job-posting-jsonld';
      script.type = 'application/ld+json';
      this.doc.head.appendChild(script);
    }
    script.textContent = JSON.stringify(ld);
  }

  protected async copyLink(): Promise<void> {
    const url = this.doc.defaultView?.location?.href ?? '';
    if (!url) return;
    try {
      await this.doc.defaultView?.navigator?.clipboard?.writeText(url);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2500);
    } catch {
      // ignore clipboard error in restricted contexts
    }
  }

  protected printPage(): void {
    this.doc.defaultView?.print?.();
  }

  private async loadSalaryInsights(jobId: string): Promise<void> {
    if (!this.jobs.salaryInsights) return;
    try {
      this.salaryInsights.set(await firstValueFrom(this.jobs.salaryInsights(jobId)));
    } catch {
      this.salaryInsights.set(null);
    }
  }

  private async loadSimilarJobs(jobId: string): Promise<void> {
    if (!this.jobs.similarJobs) return;
    try {
      this.similarJobs.set(await firstValueFrom(this.jobs.similarJobs(jobId, 4)));
    } catch {
      this.similarJobs.set([]);
    }
  }

  private async loadSkillMatch(job: Job): Promise<void> {
    const currentSession = typeof this.session?.current === 'function' ? this.session.current() : null;
    if (!currentSession || currentSession.user?.role !== 'ROLE_JOB_SEEKER' || !this.seekerRepo?.profile) {
      this.skillMatch.set(null);
      return;
    }
    try {
      const profile = await firstValueFrom(this.seekerRepo.profile());
      const names = (profile?.skills ?? []).map((s) => s.name?.trim()).filter((n): n is string => !!n);
      if (!names.length) {
        this.skillMatch.set(null);
        return;
      }
      const haystack = `${job.title} ${job.description ?? ''}`.toLowerCase();
      const matched = names.filter((n) => haystack.includes(n.toLowerCase()));
      this.skillMatch.set({ matched, total: names.length });
    } catch {
      this.skillMatch.set(null);
    }
  }

  protected isSignedIn(): boolean {
    return typeof this.session?.current === 'function' && !!this.session.current();
  }

  protected toggleReportForm(): void {
    this.reportOpen.update((v) => !v);
    this.reportMessage.set('');
    this.reportError.set('');
  }

  protected async submitReport(jobId: string): Promise<void> {
    if (!this.jobReports || this.reportSubmitting()) return;
    this.reportSubmitting.set(true);
    this.reportMessage.set('');
    this.reportError.set('');
    try {
      await firstValueFrom(this.jobReports.submitReport(jobId, this.reportReason(), this.reportDetails()));
      this.reportOpen.set(false);
      this.reportDetails.set('');
      this.reportMessage.set(this.language.text('Thank you. Your report has been submitted for admin review.', 'ขอบคุณ ส่งรายงานให้ผู้ดูแลระบบตรวจสอบเรียบร้อยแล้ว'));
    } catch (err) {
      const status = (err as HttpErrorResponse)?.status;
      this.reportError.set(
        status === 409
          ? this.language.text('You have already reported this job.', 'คุณได้รายงานประกาศงานนี้ไปแล้ว')
          : this.language.text('Unable to submit report right now.', 'ไม่สามารถส่งรายงานได้ในขณะนี้'),
      );
    } finally {
      this.reportSubmitting.set(false);
    }
  }
}
