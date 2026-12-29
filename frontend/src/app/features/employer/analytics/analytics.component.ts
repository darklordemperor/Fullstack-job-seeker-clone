import { LanguageService } from '../../../core/i18n/language.service';
import { SystemMessagePipe } from '../../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LocaleDatePipe } from '../../../core/i18n/locale-date.pipe';
import { LocaleNumberPipe } from '../../../core/i18n/locale-number.pipe';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { HIRING_ANALYTICS_REPOSITORY } from '../../../core/di/repository.tokens';
import { AnalyticsFilters } from '../../../domain/analytics.model';
import { analyticsDefaults, analyticsFilterError } from '../../../domain/analytics.rules';
import { AnalyticsStore } from './analytics.store';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';

@Component({
  selector: 'app-hiring-analytics', standalone: true, providers: [AnalyticsStore],
  imports: [SystemMessagePipe,TranslatePipe,LocaleDatePipe,LocaleNumberPipe,FormsModule, RouterLink, SkeletonComponent],
  template: `
    <main class="shell max-w-6xl py-8">
      <a routerLink="/employer/dashboard" class="text-sm font-semibold text-blue-800">{{ ('← Employer dashboard' | t) }}</a>
      <header class="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div><p class="text-xs font-bold uppercase tracking-widest text-blue-700">{{ ('Understand your hiring pipeline' | t) }}</p><h1 class="mt-2 text-3xl font-bold">{{ ('Hiring analytics' | t) }}</h1>
          <p class="mt-3 max-w-2xl text-sm leading-6 text-slate-600">{{ language.text('Follow applications from submission to recorded hiring outcomes. Choose a submission period to see how that group has progressed.','ติดตามใบสมัครตั้งแต่ส่งจนถึงผลการจ้างงานที่บันทึกไว้ เลือกช่วงที่ส่งใบสมัครเพื่อดูความคืบหน้าของกลุ่มนั้น') }}</p></div>
        <span class="rounded-full bg-blue-50 px-4 py-2 text-xs font-bold text-blue-900">{{ ('Private employer report · UTC' | t) }}</span>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="rounded-lg border border-blue-200 bg-white px-4 py-2 text-xs font-bold text-blue-800 hover:bg-blue-50 disabled:opacity-50" [disabled]="exporting()" (click)="exportCsv()">{{ language.text('Export CSV', 'ส่งออก CSV') }}</button>
          <button type="button" class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50" (click)="printReport()">{{ language.text('Print / PDF', 'พิมพ์ / PDF') }}</button>
        </div>
      </header>
      <form class="card-surface mt-6 p-5 sm:p-6" (ngSubmit)="apply()">
        <div class="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.5fr_auto]">
          <label class="grid min-w-0 gap-2 text-sm font-semibold" for="analytics-from">{{ ('Submitted from' | t) }}<input id="analytics-from" name="from" type="date" required [max]="today" class="min-h-11 min-w-0 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" [ngModel]="filters().from" (ngModelChange)="edit({ from: $event })" /></label>
          <label class="grid min-w-0 gap-2 text-sm font-semibold" for="analytics-to">{{ ('Submitted through' | t) }}<input id="analytics-to" name="to" type="date" required [max]="today" class="min-h-11 min-w-0 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" [ngModel]="filters().to" (ngModelChange)="edit({ to: $event })" /></label>
          <label class="grid min-w-0 gap-2 text-sm font-semibold" for="analytics-job">{{ ('Job' | t) }}<select id="analytics-job" name="jobId" class="min-h-11 min-w-0 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" [ngModel]="filters().jobId" (ngModelChange)="edit({ jobId: $event })">
            <option value="">{{ ('All your jobs' | t) }}</option>
            @if (unknownJob()) { <option [value]="filters().jobId">{{ ('Selected job' | t) }}</option> }
            @for (job of store.jobs(); track job.id) { <option [value]="job.id">{{ job.title }}</option> }
          </select></label>
          <button type="submit" class="min-h-11 rounded-lg bg-blue-800 px-5 py-3 text-sm font-bold text-white disabled:opacity-50" [disabled]="store.loading()">{{ ('Apply filters' | t) }}</button>
        </div>
        <div class="mt-4 flex flex-wrap items-center justify-between gap-3"><p class="text-xs leading-5 text-slate-500">{{ ('Inclusive UTC dates · Up to 366 days · Progress measured through the report time' | t) }}</p><button type="button" class="min-h-11 text-sm font-semibold text-blue-800" (click)="reset()">{{ ('Last 30 days' | t) }}</button></div>
        @if (formError()) { <p role="alert" class="mt-3 text-sm text-red-800">{{ (formError() | systemMessage) }}</p> }
        @if (store.jobsLoading()) { <p role="status" class="mt-3 text-xs text-slate-500">{{ ('Loading job choices…' | t) }}</p> }
        @if (store.jobsError()) { <p role="alert" class="mt-3 text-sm text-amber-900">{{ (store.jobsError() | systemMessage) }} <button type="button" class="underline" (click)="store.loadJobs()">{{ ('Retry job choices' | t) }}</button></p> }
      </form>
      @if (store.loading()) {
        <p role="status" class="sr-only">{{ ('Calculating hiring analytics…' | t) }}</p>
        <div aria-hidden="true" class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          @for (card of [1, 2, 3, 4]; track card) {
            <div class="card-surface p-5 space-y-3">
              <app-skeleton [height]="16" width="60%" />
              <app-skeleton [height]="36" width="42%" />
              <app-skeleton [height]="12" width="76%" />
            </div>
          }
        </div>
        <div class="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <section class="card-surface p-5 sm:p-6 space-y-5">
            <app-skeleton [height]="22" width="44%" />
            <app-skeleton [height]="14" width="84%" />
            @for (bar of [1, 2, 3]; track bar) {
              <div class="space-y-2">
                <div class="flex justify-between gap-4">
                  <app-skeleton [height]="14" width="32%" />
                  <app-skeleton [height]="14" width="22%" />
                </div>
                <app-skeleton [height]="12" width="100%" rounded="full" />
              </div>
            }
          </section>
          <section class="card-surface p-5 sm:p-6 space-y-4">
            <app-skeleton [height]="22" width="54%" />
            <app-skeleton [height]="14" width="82%" />
            @for (row of [1, 2, 3, 4, 5]; track row) {
              <div class="flex justify-between gap-4 border-t border-slate-100 pt-4">
                <app-skeleton [height]="16" width="42%" />
                <app-skeleton [height]="16" width="28px" />
              </div>
            }
          </section>
        </div>
      }
      @else if (store.error()) { <section role="alert" class="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-red-800"><h2 class="font-bold">{{ ('Report unavailable' | t) }}</h2><p class="mt-2 text-sm">{{ (store.error() | systemMessage) }}</p><button type="button" class="mt-4 min-h-11 rounded-lg border border-red-300 px-4 py-2 font-semibold" (click)="retry()">{{ ('Retry report' | t) }}</button></section> }
      @else if (store.report(); as report) {
        <div class="mt-6 flex flex-wrap justify-between gap-2 text-xs leading-5 text-slate-500"><p>{{ ('Applications submitted' | t) }} {{ report.from | localDate }} – {{ report.to | localDate }} · {{ report.jobId ? (('Selected job' | t)) : (('All your jobs' | t)) }}</p><p>{{ ('Report time:' | t) }} {{ report.asOf | localDate:'medium':'UTC' }} UTC</p></div>
        @if (report.applications === 0) { <section class="card-surface mt-6 p-8 text-center"><h2 class="text-xl font-bold">{{ ('No applications in this period' | t) }}</h2><p class="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500">{{ language.text('Choose a different submission period or job. Conversion and hiring time stay unavailable until there is enough recorded data.','เลือกช่วงเวลาที่ส่งใบสมัครหรืองานอื่น อัตราการรับเข้าทำงานและระยะเวลาจะแสดงเมื่อมีข้อมูลที่บันทึกไว้เพียงพอ') }}</p><a routerLink="/employer/manage-jobs" class="mt-4 inline-block text-sm font-semibold text-blue-800">{{ ('Manage your jobs →' | t) }}</a></section> }
        <section [attr.aria-label]="('Hiring metrics' | t)" class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <article class="card-surface p-5"><h2 class="text-sm font-semibold text-slate-500">{{ ('Applications' | t) }}</h2><p data-testid="analytics-applications" class="mt-3 text-3xl font-bold">{{ report.applications | localNumber }}</p><p class="mt-2 text-xs text-slate-500">{{ ('Submitted in the selected period' | t) }}</p></article>
          <article class="card-surface p-5"><h2 class="text-sm font-semibold text-slate-500">{{ ('Recorded hire conversion' | t) }}</h2><p data-testid="analytics-conversion" class="mt-3 text-3xl font-bold">{{ report.funnel[2].conversionPercent === null ? '—' : (report.funnel[2].conversionPercent | localNumber:'1.0-2') + '%' }}</p><p class="mt-2 text-xs text-slate-500">{{ (report.funnel[2].applications | localNumber) }} {{ ('recorded hires /' | t) }} {{ (report.applications | localNumber) }} {{ ('applications' | t) }}</p></article>
          <article class="card-surface p-5"><h2 class="text-sm font-semibold text-slate-500">{{ ('Median time to hire' | t) }}</h2><p data-testid="analytics-median" class="mt-3 text-3xl font-bold">{{ report.timeToHire.medianDays === null ? '—' : (report.timeToHire.medianDays | localNumber:'1.0-2') + (' ' + ('days' | t)) }}</p><p class="mt-2 text-xs text-slate-500">{{ ('Submission to first recorded hire' | t) }}</p></article>
          <article class="card-surface p-5"><h2 class="text-sm font-semibold text-slate-500">{{ ('Average time to hire' | t) }}</h2><p class="mt-3 text-3xl font-bold">{{ report.timeToHire.averageDays === null ? '—' : (report.timeToHire.averageDays | localNumber:'1.0-2') + (' ' + ('days' | t)) }}</p><p class="mt-2 text-xs text-slate-500">{{ (report.timeToHire.sampleSize | localNumber) }} {{ ('timestamped hires in the sample' | t) }}</p></article>
        </section>
        <div class="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <section [attr.aria-label]="('Recorded application funnel' | t)" class="card-surface min-w-0 p-5 sm:p-6"><h2 class="text-lg font-bold">{{ ('Recorded application funnel' | t) }}</h2><p class="mt-2 text-sm leading-6 text-slate-500">{{ language.text('Each stage counts distinct applications. Percentages use all applications in this period as the denominator; stages are not added together.','แต่ละขั้นตอนนับใบสมัครโดยไม่ซ้ำกัน เปอร์เซ็นต์เทียบกับใบสมัครทั้งหมดในช่วงนี้ จึงไม่ควรรวมยอดแต่ละขั้นตอนเข้าด้วยกัน') }}</p>
            <ol class="mt-6 space-y-6">@for (stage of report.funnel; track stage.status) {
              <li><div class="flex flex-wrap justify-between gap-2 text-sm"><span class="font-semibold">{{ (labels[stage.status] | t) }}</span><span>{{ stage.applications | localNumber }} · {{ stage.conversionPercent === null ? (('Not available' | t)) : (stage.conversionPercent | localNumber:'1.0-2') + '%' }}</span></div><div aria-hidden="true" class="mt-3 h-3 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full bg-blue-700" [style.width.%]="stage.conversionPercent ?? 0"></div></div></li>
            }</ol>
            @if (report.applications > 0 && report.funnel.length >= 3) {
              <div class="mt-5 grid gap-3 rounded-lg bg-slate-50 p-4 text-xs sm:grid-cols-2">
                <div>
                  <p class="text-slate-500">{{ language.text('Submitted → Reviewing rate', 'อัตราผ่านเข้าสู่ขั้นพิจารณา') }}</p>
                  <p class="mt-1 text-base font-bold text-blue-900">{{ stageRate(report.funnel[1].applications, report.funnel[0].applications) }}</p>
                </div>
                <div>
                  <p class="text-slate-500">{{ language.text('Reviewing → Hired rate', 'อัตรารับเข้าทำงานจากผู้ผ่านพิจารณา') }}</p>
                  <p class="mt-1 text-base font-bold text-emerald-800">{{ stageRate(report.funnel[2].applications, report.funnel[1].applications) }}</p>
                </div>
              </div>
            }
            <p class="mt-6 border-t pt-4 text-xs leading-5 text-slate-500">{{ language.text('Review and hire stages use recorded status events. Rejections can happen before or after review. Incomplete older histories can make this funnel incomplete.','ขั้นพิจารณาและรับเข้าทำงานใช้เหตุการณ์สถานะที่บันทึกไว้ การปฏิเสธอาจเกิดก่อนหรือหลังพิจารณา ประวัติเก่าที่ไม่ครบจึงอาจทำให้ลำดับนี้ไม่สมบูรณ์') }}</p>
          </section>
          <section [attr.aria-label]="('Current application statuses' | t)" class="card-surface min-w-0 p-5 sm:p-6"><h2 class="text-lg font-bold">{{ ('Where applications are now' | t) }}</h2><p class="mt-2 text-sm leading-6 text-slate-500">{{ ('Current statuses for this same submission group, including applications with incomplete history.' | t) }}</p><dl class="mt-5 divide-y divide-slate-100">@for (status of report.currentStatuses; track status.status) { <div class="flex justify-between gap-3 py-4 text-sm"><dt>{{ (statusLabels[status.status] | t) }}</dt><dd class="font-bold">{{ status.applications | localNumber }}</dd></div> }</dl></section>
        </div>
        @if (report.applicationsWithoutSubmissionHistory || report.timeToHire.hiredWithoutTimestamp) {
          <section class="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-950" [attr.aria-label]="('Data completeness' | t)"><h2 class="font-bold">{{ ('Some historical data is incomplete' | t) }}</h2><p class="mt-2 text-sm leading-6">{{ (report.applicationsWithoutSubmissionHistory | localNumber) }} {{ ('applications have no recorded submission event.' | t) }} {{ (report.timeToHire.hiredWithoutTimestamp | localNumber) }} {{ language.text('currently hired applications have no usable hire timestamp. Missing timestamps are excluded from hiring-time calculations, never counted as zero days.','ใบสมัครที่รับเข้าทำงานแล้วไม่มีเวลารับเข้าทำงานที่ใช้คำนวณได้ รายการที่ไม่มีเวลาจะไม่นำมาคำนวณและไม่ถือว่าเป็นศูนย์วัน') }}</p></section>
        }
        <section class="mt-6 rounded-xl bg-slate-50 p-5 text-sm leading-6 text-slate-600"><h2 class="font-bold text-slate-800">{{ ('How to read this report' | t) }}</h2><p class="mt-2">{{ language.text('Dates select when applications were submitted, not when candidates were hired. Later progress is included through the report time. Time to hire is elapsed 24-hour days; it is not time since the job was posted. Only recorded hires contribute to the average and median, so recent application groups may still be progressing.','วันที่ใช้เลือกช่วงที่ส่งใบสมัคร ไม่ใช่วันที่รับเข้าทำงาน โดยรวมความคืบหน้าจนถึงเวลารายงาน ระยะเวลาจนรับเข้าทำงานนับวันละ 24 ชั่วโมง ไม่ได้นับจากวันที่ประกาศงาน ค่าเฉลี่ยและมัธยฐานใช้เฉพาะการรับเข้าทำงานที่บันทึกไว้ กลุ่มใบสมัครล่าสุดจึงอาจยังอยู่ระหว่างดำเนินการ') }}</p></section>
      }
    </main>
  `,
})
export class AnalyticsComponent {
  protected readonly language=inject(LanguageService);
  protected readonly store = inject(AnalyticsStore);
  private readonly analyticsRepo = inject(HIRING_ANALYTICS_REPOSITORY, { optional: true });
  protected readonly exporting = signal(false);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.queryParamMap, { initialValue: this.route.snapshot.queryParamMap });
  protected readonly today = new Date().toISOString().slice(0, 10);
  protected readonly filters = signal<AnalyticsFilters>(analyticsDefaults());
  protected readonly formError = signal('');
  private appliedFilters = analyticsDefaults();
  protected readonly labels = { SUBMITTED: 'Submitted', REVIEWING: 'Recorded review', HIRED: 'Recorded hire' };
  protected readonly statusLabels = { SUBMITTED: 'Awaiting review', REVIEWING: 'In review', HIRED: 'Hired', REJECTED: 'Rejected', WITHDRAWN: 'Withdrawn' };
  protected readonly unknownJob = computed(() => !!this.filters().jobId && !this.store.jobs().some(job => job.id === this.filters().jobId));
  constructor() {
    void this.store.loadJobs();
    effect(() => {
      const params = this.params();
      const end = new Date((params.get('to') ?? this.today) + 'T00:00:00Z');
      const defaults = Number.isFinite(end.getTime()) ? analyticsDefaults(end) : analyticsDefaults();
      const filters = { from: params.get('from') ?? defaults.from, to: params.get('to') ?? defaults.to, jobId: params.get('jobId') ?? '' };
      this.appliedFilters = filters;
      this.filters.set(filters); this.formError.set(''); untracked(() => void this.store.load(filters));
    });
  }
  protected edit(change: Partial<AnalyticsFilters>) { this.filters.update(current => ({ ...current, ...change })); this.formError.set(''); }
  protected async apply() {
    const filters = this.filters(), error = analyticsFilterError(filters); this.formError.set(error ?? ''); if (error) return;
    const moved = await this.router.navigate([], { relativeTo: this.route, queryParams: { from: filters.from, to: filters.to, ...(filters.jobId ? { jobId: filters.jobId } : {}) } });
    if (!moved) await this.store.load(filters);
  }
  protected reset() { this.filters.set(analyticsDefaults()); void this.apply(); }
  protected retry() { void this.store.load(this.appliedFilters); }
  protected printReport(): void {
    if (typeof window !== 'undefined' && typeof window.print === 'function') window.print();
  }
  protected stageRate(numerator: number, denominator: number): string {
    if (denominator <= 0) return '—';
    return `${Math.round((numerator / denominator) * 1000) / 10}%`;
  }
  protected async exportCsv(): Promise<void> {
    if (!this.analyticsRepo?.exportCsv || this.exporting()) return;
    this.exporting.set(true);
    try {
      const blob = await firstValueFrom(this.analyticsRepo.exportCsv(this.appliedFilters));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hiring-analytics-${this.appliedFilters.from}-to-${this.appliedFilters.to}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      this.exporting.set(false);
    }
  }
}
