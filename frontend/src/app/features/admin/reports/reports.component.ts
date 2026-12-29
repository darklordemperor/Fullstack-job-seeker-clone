import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { JOB_REPORT_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { LocaleDatePipe } from '../../../core/i18n/locale-date.pipe';
import { JobReportStatus, JobReportView } from '../../../domain/repositories/job-report.repository.port';

@Component({
  selector: 'app-admin-reports',
  standalone: true,
  imports: [FormsModule, RouterLink, LocaleDatePipe],
  template: `
    <main class="shell py-8">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold">{{ language.text('Job reports moderation', 'คิวตรวจสอบรายงานประกาศงาน') }}</h1>
          <p class="mt-1 text-sm text-slate-600">
            {{ language.text('Review flagged listings and close violating jobs or dismiss false reports.', 'ตรวจสอบประกาศงานที่ถูกรายงานเพื่อปิดประกาศหรือยกเลิกคำร้อง') }}
          </p>
        </div>
        <a routerLink="/admin/dashboard" class="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold">
          {{ language.text('← Back to dashboard', '← กลับแดชบอร์ด') }}
        </a>
      </div>

      <div class="mt-6 flex flex-wrap gap-2">
        @for (tab of statusTabs; track tab.value) {
          <button
            type="button"
            class="rounded-full border px-4 py-1.5 text-xs font-bold transition"
            [class.bg-blue-700]="statusFilter() === tab.value"
            [class.text-white]="statusFilter() === tab.value"
            [class.border-blue-700]="statusFilter() === tab.value"
            [class.border-slate-300]="statusFilter() !== tab.value"
            (click)="selectStatus(tab.value)">
            {{ language.text(tab.en, tab.th) }}
          </button>
        }
      </div>

      @if (notice()) {
        <p role="status" class="mt-4 rounded-lg bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800">{{ notice() }}</p>
      }
      @if (error()) {
        <p role="alert" class="mt-4 rounded-lg bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700">{{ error() }}</p>
      }

      @if (loading()) {
        <p class="mt-6 text-sm text-slate-500">{{ language.text('Loading reports…', 'กำลังโหลดรายงาน…') }}</p>
      } @else if (reports().length === 0) {
        <section class="card-surface mt-6 p-8 text-center text-sm text-slate-600">
          {{ language.text('No job reports in this queue.', 'ไม่มีรายงานในสถานะนี้') }}
        </section>
      } @else {
        <section class="mt-6 space-y-4">
          @for (report of reports(); track report.id) {
            <article class="card-surface p-5">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="rounded bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800">{{ report.reason }}</span>
                    <span class="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">{{ report.status }}</span>
                    <span class="text-xs text-slate-500">{{ report.createdAt | localDate }}</span>
                  </div>
                  <h2 class="mt-2 text-lg font-bold">{{ report.jobTitle }}</h2>
                  <p class="mt-1 text-xs text-slate-500">
                    {{ language.text('Reported by', 'ผู้รายงาน') }}: {{ report.reporterEmail }} ·
                    {{ language.text('Job status', 'สถานะงาน') }}: <strong>{{ report.jobStatus }}</strong>
                  </p>
                  @if (report.details) {
                    <p class="mt-2 rounded bg-slate-50 p-3 text-sm text-slate-700">{{ report.details }}</p>
                  }
                  @if (report.resolutionNote) {
                    <p class="mt-2 text-xs text-slate-600">
                      {{ language.text('Resolution note', 'หมายเหตุการพิจารณา') }}: {{ report.resolutionNote }}
                    </p>
                  }
                </div>
                @if (report.status === 'OPEN') {
                  <div class="flex flex-col gap-2 sm:w-64">
                    <input
                      type="text"
                      class="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                      [placeholder]="language.text('Optional resolution note', 'หมายเหตุเพิ่มเติม (ไม่บังคับ)')"
                      [ngModel]="notes()[report.id] || ''"
                      (ngModelChange)="setNote(report.id, $event)" />
                    <div class="flex gap-2">
                      <button
                        type="button"
                        class="flex-1 rounded-md bg-red-700 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                        [disabled]="busyId() === report.id"
                        (click)="resolve(report.id, 'CLOSE_JOB')">
                        {{ language.text('Close job', 'ปิดประกาศงาน') }}
                      </button>
                      <button
                        type="button"
                        class="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 disabled:opacity-50"
                        [disabled]="busyId() === report.id"
                        (click)="resolve(report.id, 'DISMISS')">
                        {{ language.text('Dismiss', 'ยกเลิกคำร้อง') }}
                      </button>
                    </div>
                  </div>
                }
              </div>
            </article>
          }
        </section>
      }
    </main>
  `,
})
export class AdminReportsComponent implements OnInit {
  private readonly repo = inject(JOB_REPORT_REPOSITORY);
  protected readonly language = inject(LanguageService);

  protected readonly statusTabs: { value: JobReportStatus | 'ALL'; en: string; th: string }[] = [
    { value: 'OPEN', en: 'Open', th: 'รอตรวจสอบ' },
    { value: 'RESOLVED_CLOSED', en: 'Closed jobs', th: 'ปิดงานแล้ว' },
    { value: 'DISMISSED', en: 'Dismissed', th: 'ยกเลิกคำร้อง' },
    { value: 'ALL', en: 'All', th: 'ทั้งหมด' },
  ];

  protected readonly statusFilter = signal<JobReportStatus | 'ALL'>('OPEN');
  protected readonly reports = signal<JobReportView[]>([]);
  protected readonly loading = signal(false);
  protected readonly busyId = signal<string | null>(null);
  protected readonly notice = signal('');
  protected readonly error = signal('');
  protected readonly notes = signal<Record<string, string>>({});

  ngOnInit(): void {
    void this.load();
  }

  protected selectStatus(status: JobReportStatus | 'ALL'): void {
    this.statusFilter.set(status);
    void this.load();
  }

  protected setNote(reportId: string, value: string): void {
    this.notes.update((curr) => ({ ...curr, [reportId]: value }));
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      this.reports.set(await firstValueFrom(this.repo.listReports(this.statusFilter())));
    } catch {
      this.error.set(this.language.text('Unable to load job reports.', 'ไม่สามารถโหลดรายการรายงานงานได้'));
    } finally {
      this.loading.set(false);
    }
  }

  protected async resolve(reportId: string, action: 'CLOSE_JOB' | 'DISMISS'): Promise<void> {
    this.busyId.set(reportId);
    this.notice.set('');
    this.error.set('');
    try {
      await firstValueFrom(this.repo.resolveReport(reportId, action, this.notes()[reportId] ?? ''));
      this.notice.set(
        action === 'CLOSE_JOB'
          ? this.language.text('Job closed and report resolved.', 'ปิดประกาศงานและดำเนินการรายงานแล้ว')
          : this.language.text('Report dismissed.', 'ยกเลิกคำร้องแล้ว'),
      );
      await this.load();
    } catch {
      this.error.set(this.language.text('Unable to resolve report.', 'ไม่สามารถดำเนินการรายงานได้'));
    } finally {
      this.busyId.set(null);
    }
  }
}
