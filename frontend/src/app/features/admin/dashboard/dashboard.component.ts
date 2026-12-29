import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LocaleNumberPipe } from '../../../core/i18n/locale-number.pipe';
import { Component, inject, OnInit, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AdminStats } from '../../../domain/admin.model';
import { PlatformOverview } from '../../../domain/repositories/admin.repository.port';
import { RouterLink } from '@angular/router';
import { ADMIN_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [TranslatePipe,LocaleNumberPipe,RouterLink,SkeletonComponent],
  template: `
    <main class="shell py-8">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold">{{ ('Admin dashboard' | t) }}</h1>
          <p class="mt-2 text-sm text-slate-600">{{ ('Monitor platform usage, users, and job activity.' | t) }}</p>
        </div>
        <div class="flex flex-wrap gap-3">
          <a routerLink="/admin/reports" class="rounded-md border border-red-200 bg-red-50 px-5 py-3 text-sm font-bold text-red-900">{{ language.text('Job reports', 'รายงานประกาศงาน') }}</a>
          <a routerLink="/admin/announcements" class="rounded-md border border-amber-200 bg-amber-50 px-5 py-3 text-sm font-bold text-amber-900">{{ language.text('Announcements', 'ประกาศระบบ') }}</a>
          <a routerLink="/admin/audit" class="rounded-md border border-blue-200 bg-blue-50 px-5 py-3 text-sm font-bold text-blue-900">{{ language.text('Audit explorer', 'ตรวจสอบประวัติระบบ') }}</a>
          <a routerLink="/jobs" class="rounded-md border border-slate-300 px-5 py-3 text-sm font-bold">{{ ('Browse jobs' | t) }}</a>
        </div>
      </div>
      @if (loading()) {
        <p class="sr-only" role="status">{{ ('Loading statistics…' | t) }}</p>
        <div aria-hidden="true" class="mt-7 grid gap-4 md:grid-cols-4">
          @for (card of [1, 2, 3, 4, 5, 6, 7, 8]; track card) {
            <div class="card-surface p-5 space-y-3">
              <app-skeleton [height]="16" width="54%" />
              <app-skeleton [height]="36" width="40%" />
            </div>
          }
        </div>
        <div aria-hidden="true" class="mt-8 grid gap-5 lg:grid-cols-2">
          @for (panel of [1, 2]; track panel) {
            <div class="card-surface p-6 space-y-5">
              <div class="space-y-2">
                <app-skeleton [height]="20" width="38%" />
                <app-skeleton [height]="14" width="56%" />
              </div>
              @for (bar of [1, 2, 3]; track bar) {
                <div class="space-y-2">
                  <div class="flex justify-between gap-4">
                    <app-skeleton [height]="14" width="34%" />
                    <app-skeleton [height]="14" width="32px" />
                  </div>
                  <app-skeleton [height]="12" width="100%" rounded="full" />
                </div>
              }
            </div>
          }
        </div>
      }
      @if (error()) { <p class="mt-6 text-red-700" role="alert">{{ ('Unable to load statistics.' | t) }} <button (click)="load()" class="underline">{{ ('Retry' | t) }}</button></p> }
      @if (stats(); as stats) {
        <section class="mt-7 grid gap-4 md:grid-cols-4">
          @for (metric of [
            { label: 'Users', value: stats.totalUsers },
            { label: 'Job seekers', value: stats.totalJobSeekers },
            { label: 'Employers', value: stats.totalEmployers },
            { label: 'Jobs', value: stats.totalJobs },
            { label: 'Applications', value: stats.totalApplications },
            { label: 'New users', value: stats.newUsersThisMonth },
            { label: 'New jobs', value: stats.newJobsThisMonth },
            { label: 'Active jobs', value: stats.activeJobs },
          ]; track metric.label) {
            <article class="card-surface p-5">
              <p class="text-sm text-slate-500">{{ (metric.label | t) }}</p>
              <p class="mt-3 text-3xl font-bold">{{ (metric.value | localNumber) }}</p>
            </article>
          }
        </section>
        <section class="mt-8 grid gap-5 lg:grid-cols-2">
          <article class="card-surface p-6">
            <h2 class="font-bold">{{ ('User usage' | t) }}</h2>
            <p class="mt-1 text-sm text-slate-500">{{ ('Current account distribution' | t) }}</p>
            <div class="mt-6 space-y-5">
              @for (bar of [
                { label: 'Job seekers', value: stats.totalJobSeekers, tone: 'bg-[#174ea6]' },
                { label: 'Employers', value: stats.totalEmployers, tone: 'bg-pink-600' },
                { label: 'New this month', value: stats.newUsersThisMonth, tone: 'bg-emerald-500' },
              ]; track bar.label) {
                <div>
                  <div class="flex justify-between text-sm"><span>{{ (bar.label | t) }}</span><strong>{{ (bar.value | localNumber) }}</strong></div>
                  <div class="mt-2 h-3 overflow-hidden rounded-full bg-slate-100">
                    <div class="h-full rounded-full {{ bar.tone }}" [style.width.%]="percentage(bar.value, stats.totalUsers)"></div>
                  </div>
                </div>
              }
            </div>
          </article>
          <article class="card-surface p-6">
            <h2 class="font-bold">{{ ('Job activity' | t) }}</h2>
            <p class="mt-1 text-sm text-slate-500">{{ ('Published and recently created jobs' | t) }}</p>
            <div class="mt-6 space-y-5">
              @for (bar of [
                { label: 'Active jobs', value: stats.activeJobs, tone: 'bg-[#174ea6]' },
                { label: 'New this month', value: stats.newJobsThisMonth, tone: 'bg-pink-600' },
                { label: 'Applications', value: stats.totalApplications, tone: 'bg-emerald-500' },
              ]; track bar.label) {
                <div>
                  <div class="flex justify-between text-sm"><span>{{ (bar.label | t) }}</span><strong>{{ (bar.value | localNumber) }}</strong></div>
                  <div class="mt-2 h-3 overflow-hidden rounded-full bg-slate-100">
                    <div class="h-full rounded-full {{ bar.tone }}" [style.width.%]="percentage(bar.value, max(stats.totalJobs, stats.totalApplications))"></div>
                  </div>
                </div>
              }
            </div>
          </article>
        </section>
        @if (overview(); as ops) {
          <section class="card-surface mt-8 p-6">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 class="font-bold">{{ language.text('Operations & platform health', 'สุขภาพระบบและการดำเนินงาน') }}</h2>
                <p class="mt-1 text-xs text-slate-500">{{ language.text('Live queue, expiration, and 7-day activity counters', 'คิวอีเมล งานหมดอายุ และสถิติย้อนหลัง 7 วัน') }}</p>
              </div>
              <div class="flex flex-wrap gap-2">
                <button type="button" class="rounded border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900 disabled:opacity-50" [disabled]="expiring()" (click)="sendDiagnosticEmail()">
                  {{ language.text('Send test email', 'ส่งอีเมลทดสอบ') }}
                </button>
                <button type="button" class="rounded border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-900 disabled:opacity-50" [disabled]="expiring()" (click)="recoverEmails()">
                  {{ language.text('Recover stuck emails', 'กู้คืนอีเมลที่ค้าง') }}
                </button>
                <button type="button" class="rounded border border-purple-300 bg-purple-50 px-3 py-1.5 text-xs font-bold text-purple-900 disabled:opacity-50" [disabled]="expiring()" (click)="runRetentionCleanup()">
                  {{ language.text('Run DB cleanup', 'ล้างข้อมูลหมดอายุ') }}
                </button>
                <button type="button" class="rounded border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 disabled:opacity-50" [disabled]="expiring()" (click)="expireOverdue()">
                  {{ language.text('Close overdue jobs', 'ปิดงานที่หมดอายุ') }} ({{ ops.overdueActiveJobs }})
                </button>
              </div>
            </div>
            @if (expireNotice()) { <p role="status" class="mt-3 text-xs font-semibold text-emerald-700">{{ expireNotice() }}</p> }
            <div class="mt-4 grid gap-4 sm:grid-cols-4 text-sm">
              <div class="rounded-lg bg-slate-50 p-3"><p class="text-xs text-slate-500">{{ language.text('Pending emails', 'อีเมลรอส่ง') }}</p><p class="mt-1 text-xl font-bold">{{ ops.pendingEmails | localNumber }}</p></div>
              <div class="rounded-lg bg-slate-50 p-3"><p class="text-xs text-slate-500">{{ language.text('Failed emails', 'อีเมลส่งไม่สำเร็จ') }}</p><p class="mt-1 text-xl font-bold text-red-700">{{ ops.failedEmails | localNumber }}</p></div>
              <div class="rounded-lg bg-slate-50 p-3"><p class="text-xs text-slate-500">{{ language.text('Applications (7d)', 'ใบสมัคร (7 วัน)') }}</p><p class="mt-1 text-xl font-bold">{{ ops.applicationsLast7Days | localNumber }}</p></div>
              <div class="rounded-lg bg-slate-50 p-3"><p class="text-xs text-slate-500">{{ language.text('Audit events (7d)', 'บันทึกตรวจสอบ (7 วัน)') }}</p><p class="mt-1 text-xl font-bold">{{ ops.auditEventsLast7Days | localNumber }}</p></div>
            </div>
          </section>
        }
      }
    </main>
  `,
})
export class AdminDashboardComponent implements OnInit {
  private readonly repository = inject(ADMIN_REPOSITORY);
  protected readonly language = inject(LanguageService);
  protected readonly stats = signal<AdminStats | null>(null);
  protected readonly overview = signal<PlatformOverview | null>(null);
  protected readonly expiring = signal(false);
  protected readonly expireNotice = signal('');
  protected readonly error = signal(false);
  protected readonly loading = signal(false);
  ngOnInit(): void { void this.load(); }
  protected async load(): Promise<void> {
    this.loading.set(true); this.error.set(false);
    try {
      this.stats.set(await firstValueFrom(this.repository.stats()));
      if (this.repository.metricsOverview) {
        this.overview.set(await firstValueFrom(this.repository.metricsOverview()).catch(() => null));
      }
    }
    catch { this.error.set(true); this.stats.set(null); }
    finally { this.loading.set(false); }
  }

  protected async sendDiagnosticEmail(): Promise<void> {
    if (!this.repository.sendTestEmail || this.expiring()) return;
    this.expiring.set(true);
    this.expireNotice.set('');
    try {
      const res = await firstValueFrom(this.repository.sendTestEmail());
      this.expireNotice.set(this.language.text(`Test email queued (${res.outboxId.slice(0, 8)}).`, `คิวอีเมลทดสอบแล้ว (${res.outboxId.slice(0, 8)})`));
      if (this.repository.metricsOverview) {
        this.overview.set(await firstValueFrom(this.repository.metricsOverview()).catch(() => this.overview()));
      }
    } finally {
      this.expiring.set(false);
    }
  }

  protected async recoverEmails(): Promise<void> {
    if (!this.repository.recoverStuckEmails || this.expiring()) return;
    this.expiring.set(true);
    this.expireNotice.set('');
    try {
      const res = await firstValueFrom(this.repository.recoverStuckEmails());
      this.expireNotice.set(this.language.text(`Re-queued ${res.requeuedCount} stuck email(s).`, `นำอีเมลที่ค้างกลับเข้าคิวแล้ว ${res.requeuedCount} รายการ`));
      if (this.repository.metricsOverview) {
        this.overview.set(await firstValueFrom(this.repository.metricsOverview()).catch(() => this.overview()));
      }
    } finally {
      this.expiring.set(false);
    }
  }

  protected async runRetentionCleanup(): Promise<void> {
    if (!this.repository.runRetentionCleanup || this.expiring()) return;
    this.expiring.set(true);
    this.expireNotice.set('');
    try {
      const res = await firstValueFrom(this.repository.runRetentionCleanup());
      this.expireNotice.set(
        this.language.text(
          `Cleanup finished: ${res.deletedRefreshTokens} tokens, ${res.deletedAccountActions} actions, ${res.deletedOutboxEmails} outbox emails purged.`,
          `ล้างข้อมูลเสร็จสิ้น: ลบโทเคน ${res.deletedRefreshTokens}, คำขอ ${res.deletedAccountActions}, อีเมลเก่า ${res.deletedOutboxEmails} รายการ`,
        ),
      );
      if (this.repository.metricsOverview) {
        this.overview.set(await firstValueFrom(this.repository.metricsOverview()).catch(() => this.overview()));
      }
    } finally {
      this.expiring.set(false);
    }
  }

  protected async expireOverdue(): Promise<void> {
    if (!this.repository.expireOverdueJobs || this.expiring()) return;
    this.expiring.set(true);
    this.expireNotice.set('');
    try {
      const res = await firstValueFrom(this.repository.expireOverdueJobs());
      this.expireNotice.set(this.language.text(`Closed ${res.closedCount} expired job(s).`, `ปิดงานที่หมดอายุแล้ว ${res.closedCount} รายการ`));
      if (this.repository.metricsOverview) {
        this.overview.set(await firstValueFrom(this.repository.metricsOverview()).catch(() => this.overview()));
      }
    } finally {
      this.expiring.set(false);
    }
  }

  protected percentage(value: number, total: number): number {
    return total <= 0 ? 0 : Math.max(4, Math.round(value / total * 100));
  }

  protected max(left: number, right: number): number {
    return Math.max(left, right);
  }
}
