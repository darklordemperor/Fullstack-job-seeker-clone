import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ANNOUNCEMENT_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { LocaleDatePipe } from '../../../core/i18n/locale-date.pipe';
import { AnnouncementSeverity, AnnouncementView } from '../../../domain/repositories/announcement.repository.port';

@Component({
  selector: 'app-admin-announcements',
  standalone: true,
  imports: [FormsModule, RouterLink, LocaleDatePipe],
  template: `
    <main class="shell max-w-4xl py-8">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold">{{ language.text('Platform announcements', 'ประกาศแจ้งเตือนทั้งระบบ') }}</h1>
          <p class="mt-1 text-sm text-slate-600">{{ language.text('Publish site-wide banners for maintenance windows or important notices.', 'สร้างแบนเนอร์ประกาศแจ้งเตือนผู้ใช้ทุกคนบนแพลตฟอร์ม') }}</p>
        </div>
        <a routerLink="/admin/dashboard" class="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold">{{ language.text('← Back to dashboard', '← กลับแดชบอร์ด') }}</a>
      </div>

      <form class="card-surface mt-6 grid gap-3 p-5" (ngSubmit)="publish()">
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="grid gap-1 text-xs font-semibold">{{ language.text('Title', 'หัวข้อประกาศ') }}
            <input name="title" required maxlength="120" class="rounded border border-slate-300 px-3 py-2 text-sm" [ngModel]="title()" (ngModelChange)="title.set($event)" />
          </label>
          <label class="grid gap-1 text-xs font-semibold">{{ language.text('Severity', 'ระดับความสำคัญ') }}
            <select name="severity" class="rounded border border-slate-300 px-3 py-2 text-sm" [ngModel]="severity()" (ngModelChange)="severity.set($event)">
              <option value="INFO">{{ language.text('Info', 'ข้อมูลทั่วไป') }}</option>
              <option value="WARNING">{{ language.text('Warning', 'คำเตือน') }}</option>
              <option value="MAINTENANCE">{{ language.text('Maintenance', 'ปิดปรับปรุงระบบ') }}</option>
            </select>
          </label>
        </div>
        <label class="grid gap-1 text-xs font-semibold">{{ language.text('Message', 'ข้อความ') }}
          <textarea name="message" required maxlength="500" class="rounded border border-slate-300 p-2.5 text-sm" [ngModel]="message()" (ngModelChange)="message.set($event)"></textarea>
        </label>
        <div>
          <button type="submit" class="rounded-md bg-blue-800 px-4 py-2 text-xs font-bold text-white disabled:opacity-50" [disabled]="busy() || !title().trim() || !message().trim()">
            {{ language.text('Publish announcement', 'เผยแพร่ประกาศ') }}
          </button>
        </div>
      </form>

      @if (notice()) { <p role="status" class="mt-4 rounded bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800">{{ notice() }}</p> }
      @if (error()) { <p role="alert" class="mt-4 rounded bg-red-50 px-4 py-2 text-xs font-semibold text-red-700">{{ error() }}</p> }

      <section class="mt-6 space-y-3">
        @for (item of items(); track item.id) {
          <article class="card-surface flex flex-wrap items-start justify-between gap-3 p-4">
            <div>
              <div class="flex items-center gap-2 text-xs">
                <span class="rounded bg-slate-100 px-2 py-0.5 font-bold">{{ item.severity }}</span>
                <span class="font-semibold" [class.text-emerald-700]="item.active" [class.text-slate-400]="!item.active">
                  {{ item.active ? language.text('Active', 'กำลังแสดง') : language.text('Inactive', 'ปิดแล้ว') }}
                </span>
                <span class="text-slate-500">{{ item.createdAt | localDate }}</span>
              </div>
              <h2 class="mt-1 font-bold">{{ item.title }}</h2>
              <p class="mt-1 text-sm text-slate-600">{{ item.message }}</p>
            </div>
            @if (item.active) {
              <button type="button" class="rounded border border-red-300 px-3 py-1.5 text-xs font-bold text-red-700 disabled:opacity-50" [disabled]="busy()" (click)="deactivate(item.id)">
                {{ language.text('Deactivate', 'ปิดประกาศ') }}
              </button>
            }
          </article>
        } @empty {
          <p class="card-surface p-6 text-center text-sm text-slate-500">{{ language.text('No announcements yet.', 'ยังไม่มีประกาศ') }}</p>
        }
      </section>
    </main>
  `,
})
export class AdminAnnouncementsComponent implements OnInit {
  private readonly repo = inject(ANNOUNCEMENT_REPOSITORY);
  protected readonly language = inject(LanguageService);

  protected readonly items = signal<AnnouncementView[]>([]);
  protected readonly title = signal('');
  protected readonly message = signal('');
  protected readonly severity = signal<AnnouncementSeverity>('INFO');
  protected readonly busy = signal(false);
  protected readonly notice = signal('');
  protected readonly error = signal('');

  ngOnInit(): void {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.error.set('');
    try {
      this.items.set(await firstValueFrom(this.repo.listAll()));
    } catch {
      this.error.set(this.language.text('Unable to load announcements.', 'ไม่สามารถโหลดรายการประกาศได้'));
    }
  }

  protected async publish(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.notice.set('');
    this.error.set('');
    try {
      await firstValueFrom(this.repo.create({ title: this.title(), message: this.message(), severity: this.severity() }));
      this.title.set('');
      this.message.set('');
      this.notice.set(this.language.text('Announcement published.', 'เผยแพร่ประกาศเรียบร้อยแล้ว'));
      await this.load();
    } catch {
      this.error.set(this.language.text('Unable to publish announcement.', 'ไม่สามารถเผยแพร่ประกาศได้'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async deactivate(id: string): Promise<void> {
    this.busy.set(true);
    this.notice.set('');
    this.error.set('');
    try {
      await firstValueFrom(this.repo.deactivate(id));
      this.notice.set(this.language.text('Announcement deactivated.', 'ปิดประกาศเรียบร้อยแล้ว'));
      await this.load();
    } catch {
      this.error.set(this.language.text('Unable to deactivate announcement.', 'ไม่สามารถปิดประกาศได้'));
    } finally {
      this.busy.set(false);
    }
  }
}
