import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ADMIN_AUDIT_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { LocaleDatePipe } from '../../../core/i18n/locale-date.pipe';
import { LocaleNumberPipe } from '../../../core/i18n/locale-number.pipe';
import { AdminAuditEntry, AdminSystemHealth } from '../../../domain/admin-audit.model';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';

@Component({
  selector: 'app-admin-audit',
  standalone: true,
  imports: [FormsModule, LocaleDatePipe, LocaleNumberPipe, PaginationComponent],
  template: `
    <main class="shell max-w-5xl py-8">
      <h1 class="text-3xl font-bold">{{ language.text('Audit log & system health', 'ประวัติการตรวจสอบและสถานะระบบ') }}</h1>
      <p class="mt-2 text-sm text-slate-600">{{ language.text('Review administrative moderation actions and monitor transactional mail outbox queues.', 'ตรวจสอบบันทึกการจัดการของผู้ดูแลระบบและติดตามสถานะคิวส่งอีเมล') }}</p>

      @if (health(); as h) {
        <section class="mt-6 grid gap-4 sm:grid-cols-3">
          <article class="card-surface p-5">
            <p class="text-xs font-semibold uppercase text-slate-500">{{ language.text('Pending emails', 'อีเมลรอส่ง') }}</p>
            <p class="mt-2 text-2xl font-bold">{{ h.pendingEmails | localNumber }}</p>
          </article>
          <article class="card-surface p-5">
            <p class="text-xs font-semibold uppercase text-slate-500">{{ language.text('Failed emails', 'อีเมลส่งไม่สำเร็จ') }}</p>
            <p class="mt-2 text-2xl font-bold text-red-700">{{ h.failedEmails | localNumber }}</p>
          </article>
          <article class="card-surface p-5">
            <p class="text-xs font-semibold uppercase text-slate-500">{{ language.text('Audit records', 'บันทึกตรวจสอบทั้งหมด') }}</p>
            <p class="mt-2 text-2xl font-bold">{{ h.totalAuditEvents | localNumber }}</p>
          </article>
        </section>
      }

      <div class="mt-6 flex flex-wrap items-end justify-between gap-3">
        <label class="grid gap-1 text-sm font-semibold">{{ language.text('Filter by action', 'กรองตามประเภทการกระทำ') }}
          <input type="text" class="rounded-md border bg-white px-3 py-2 text-sm" [placeholder]="language.text('e.g. BAN_USER', 'เช่น BAN_USER')" [ngModel]="actionFilter()" (ngModelChange)="actionFilter.set($event)" />
        </label>
        <button type="button" class="rounded-md bg-blue-800 px-4 py-2 text-sm font-bold text-white" (click)="load(0)">{{ language.text('Apply filter', 'กรองข้อมูล') }}</button>
      </div>

      @if (error()) { <p role="alert" class="mt-4 rounded bg-red-50 p-4 text-sm text-red-800">{{ error() }}</p> }

      <section class="card-surface mt-5 overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th class="p-3">{{ language.text('Timestamp', 'เวลา') }}</th>
              <th class="p-3">{{ language.text('Action', 'การกระทำ') }}</th>
              <th class="p-3">{{ language.text('Target', 'เป้าหมาย') }}</th>
              <th class="p-3">{{ language.text('Reason', 'เหตุผล') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y">
            @for (row of logs(); track row.id) {
              <tr>
                <td class="p-3 text-xs text-slate-500">{{ row.createdAt | localDate:'short' }}</td>
                <td class="p-3 font-semibold">{{ row.action }}</td>
                <td class="p-3 text-xs">{{ row.targetType }} · {{ row.targetId }}</td>
                <td class="p-3 text-slate-700">{{ row.reason }}</td>
              </tr>
            } @empty {
              <tr><td colspan="4" class="p-6 text-center text-slate-500">{{ language.text('No audit entries found.', 'ไม่พบประวัติการตรวจสอบ') }}</td></tr>
            }
          </tbody>
        </table>
      </section>
      <app-pagination [page]="page()" [totalPages]="totalPages()" (pageChange)="load($event)" />
    </main>
  `,
})
export class AdminAuditComponent implements OnInit {
  private readonly repo = inject(ADMIN_AUDIT_REPOSITORY);
  protected readonly language = inject(LanguageService);

  protected readonly logs = signal<AdminAuditEntry[]>([]);
  protected readonly health = signal<AdminSystemHealth | null>(null);
  protected readonly actionFilter = signal('');
  protected readonly page = signal(0);
  protected readonly totalPages = signal(1);
  protected readonly error = signal('');

  ngOnInit(): void {
    void this.loadHealth();
    void this.load(0);
  }

  private async loadHealth(): Promise<void> {
    try {
      this.health.set(await firstValueFrom(this.repo.systemHealth()));
    } catch {
      this.health.set(null);
    }
  }

  protected async load(page: number): Promise<void> {
    this.error.set('');
    try {
      const res = await firstValueFrom(this.repo.auditLogs(this.actionFilter().trim(), page, 20));
      this.logs.set(res.content);
      this.page.set(res.page);
      this.totalPages.set(res.totalPages);
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : this.language.text('Unable to load audit logs.', 'ไม่สามารถโหลดประวัติการตรวจสอบได้'));
    }
  }
}
