import { SystemMessagePipe } from '../../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LocaleNumberPipe } from '../../../core/i18n/locale-number.pipe';
import { LocaleDatePipe } from '../../../core/i18n/locale-date.pipe';

import { Component, HostListener, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { SAVED_JOB_NOTE_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { SavedJobNote, SavedJobPriority } from '../../../domain/repositories/saved-job-note.repository.port';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';
import { SavedJobsStore } from './saved-jobs.store';

@Component({
  selector: 'app-saved-jobs', standalone: true,
  imports: [SystemMessagePipe,TranslatePipe,LocaleNumberPipe,LocaleDatePipe,FormsModule,RouterLink, PaginationComponent, SkeletonComponent], providers: [SavedJobsStore],
  styles: [`a { color: #174ea6; } a.primary-action { color: #fff; }`],
  template: `
    <main class="shell max-w-5xl py-8 sm:py-12">
      <header class="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div><p class="text-xs font-bold uppercase tracking-wider text-[#174ea6]">{{ ('Your next opportunity' | t) }}</p>
          <h1 class="mt-2 text-3xl font-bold">{{ ('Saved jobs' | t) }}</h1>
          <p class="mt-3 text-sm text-slate-600">{{ ('Keep your shortlist together and apply when you are ready.' | t) }}</p>
        </div>
        <a routerLink="/jobs" class="rounded-lg border border-[#174ea6] px-4 py-3 text-sm font-bold text-[#174ea6]">{{ ('Find more jobs' | t) }}</a>
      </header>
      @if (store.removalError()) { <p role="alert" class="mb-4 rounded-lg bg-red-50 p-4 text-sm text-red-800">{{ (store.removalError() | systemMessage) }}</p> }
      @if (store.loading()) {
        <p role="status" class="sr-only">{{ ('Loading saved jobs…' | t) }}</p>
        <div aria-hidden="true" class="grid gap-4">
          @for (row of [1, 2, 3]; track row) {
            <div class="card-surface flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div class="flex-1 space-y-3">
                <app-skeleton [height]="24" width="144px" rounded="full" />
                <app-skeleton [height]="22" width="58%" />
                <app-skeleton [height]="16" width="42%" />
                <app-skeleton [height]="14" width="28%" />
              </div>
              <div class="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                <app-skeleton [height]="44" width="112px" rounded="lg" />
                <app-skeleton [height]="44" width="112px" rounded="lg" />
              </div>
            </div>
          }
        </div>
      } @else if (store.error()) {
        <section role="alert" class="card-surface p-8 text-center">
          <p class="text-red-800">{{ (store.error() | systemMessage) }}</p>
          <button type="button" class="mt-4 rounded-lg border px-5 py-3 font-semibold text-[#174ea6]" (click)="store.load()">{{ ('Retry' | t) }}</button>
        </section>
      } @else if (store.jobs().length) {
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p class="text-sm text-slate-600">{{ (store.total() | localNumber) }} {{ ('saved' | t) }} {{ store.total() === 1 ? (('job' | t)) : (('jobs' | t)) }}</p>
          <div class="flex flex-wrap items-center gap-2">
            <input type="search" class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              [placeholder]="language.text('Search saved jobs…', 'ค้นหางานที่บันทึก…')"
              [ngModel]="searchText()" (ngModelChange)="searchText.set($event)" />
            <select class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
              [attr.aria-label]="language.text('Filter by priority', 'กรองตามลำดับความสำคัญ')"
              [ngModel]="priorityFilter()" (ngModelChange)="priorityFilter.set($event)">
              <option value="ALL">{{ language.text('All priorities', 'ทุกระดับความสำคัญ') }}</option>
              <option value="HIGH">{{ language.text('High priority', 'สำคัญมาก') }}</option>
              <option value="MEDIUM">{{ language.text('Medium priority', 'ปานกลาง') }}</option>
              <option value="LOW">{{ language.text('Low priority', 'สำคัญน้อย') }}</option>
            </select>
            <button type="button" class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-600" (click)="exportCsv()">
              {{ language.text('Export CSV', 'ส่งออก CSV') }}
            </button>
            @if (selectedIds().length) {
              <button type="button" class="rounded-lg bg-[#174ea6] px-4 py-2 text-xs font-bold text-white disabled:opacity-50" [disabled]="comparedJobs().length < 2" (click)="comparing.set(!comparing())">
                {{ comparing() ? language.text('Hide comparison', 'ซ่อนตารางเปรียบเทียบ') : language.text('Compare selected (' + selectedIds().length + '/3)', 'เปรียบเทียบที่เลือก (' + selectedIds().length + '/3)') }}
              </button>
              <button type="button" class="text-xs font-semibold text-slate-600 underline" (click)="clearSelection()">{{ language.text('Clear', 'ล้าง') }}</button>
            }
          </div>
        </div>
        @if (comparing() && comparedJobs().length >= 2) {
          <section class="card-surface mb-6 overflow-x-auto p-5" [attr.aria-label]="language.text('Job comparison', 'เปรียบเทียบงาน')">
            <h2 class="text-base font-bold">{{ language.text('Side-by-side comparison', 'เปรียบเทียบงานแบบเคียงข้าง') }}</h2>
            <table class="mt-3 w-full text-left text-sm">
              <thead>
                <tr class="border-b text-xs uppercase text-slate-500">
                  <th class="py-2 pr-4">{{ language.text('Field', 'หัวข้อ') }}</th>
                  @for (job of comparedJobs(); track job.jobId) {
                    <th class="py-2 pr-4 font-bold text-slate-900">{{ job.title }}</th>
                  }
                </tr>
              </thead>
              <tbody class="divide-y">
                <tr>
                  <td class="py-2 pr-4 font-semibold text-slate-600">{{ language.text('Company', 'บริษัท') }}</td>
                  @for (job of comparedJobs(); track job.jobId) { <td class="py-2 pr-4">{{ job.companyName }}</td> }
                </tr>
                <tr>
                  <td class="py-2 pr-4 font-semibold text-slate-600">{{ language.text('Location', 'สถานที่') }}</td>
                  @for (job of comparedJobs(); track job.jobId) { <td class="py-2 pr-4">{{ job.location || '—' }}</td> }
                </tr>
                <tr>
                  <td class="py-2 pr-4 font-semibold text-slate-600">{{ language.text('Status', 'สถานะ') }}</td>
                  @for (job of comparedJobs(); track job.jobId) { <td class="py-2 pr-4">{{ job.status }}</td> }
                </tr>
                <tr>
                  <td class="py-2 pr-4 font-semibold text-slate-600">{{ language.text('Saved date', 'วันที่บันทึก') }}</td>
                  @for (job of comparedJobs(); track job.jobId) { <td class="py-2 pr-4">{{ job.savedAt | localDate:'mediumDate' }}</td> }
                </tr>
                <tr>
                  <td class="py-2 pr-4 font-semibold text-slate-600">{{ language.text('Priority', 'ลำดับความสำคัญ') }}</td>
                  @for (job of comparedJobs(); track job.jobId) { <td class="py-2 pr-4">{{ noteFor(job.jobId)?.priority || 'MEDIUM' }}</td> }
                </tr>
                <tr>
                  <td class="py-2 pr-4 font-semibold text-slate-600">{{ language.text('Personal note', 'บันทึกส่วนตัว') }}</td>
                  @for (job of comparedJobs(); track job.jobId) { <td class="py-2 pr-4">{{ noteFor(job.jobId)?.note || '—' }}</td> }
                </tr>
              </tbody>
            </table>
          </section>
        }
        <div class="grid gap-4">
          @for (job of filteredJobs(); track job.jobId) {
            <article class="card-surface flex min-w-0 flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div class="min-w-0 flex-1 break-words">
                <span class="inline-flex rounded-full px-3 py-1 text-xs font-semibold"
                  [class]="job.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'">

                  {{ job.status === 'ACTIVE' ? (('Accepting applications' | t)) : job.status === 'CLOSED' ? (('Closed' | t)) : (('Unavailable' | t)) }}
                </span>
                <h2 class="mt-3 text-lg font-bold">{{ job.title }}</h2>
                <p class="mt-1 text-sm text-slate-600">{{ job.companyName }}{{ job.location ? ' · ' + job.location : '' }}</p>
                <p class="mt-2 text-xs text-slate-500">{{ ('Saved' | t) }} {{ job.savedAt | localDate:'mediumDate' }}</p>
                <div class="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <select class="rounded border border-slate-300 bg-white px-2 py-1 font-semibold" [attr.aria-label]="language.text('Priority', 'ลำดับความสำคัญ')" [ngModel]="draftPriority(job.jobId)" (ngModelChange)="saveNote(job.jobId, $event, draftNote(job.jobId))">
                    <option value="HIGH">{{ language.text('High priority', 'สำคัญมาก') }}</option>
                    <option value="MEDIUM">{{ language.text('Medium priority', 'ปานกลาง') }}</option>
                    <option value="LOW">{{ language.text('Low priority', 'สำคัญน้อย') }}</option>
                  </select>
                  <input type="text" maxlength="1000" class="min-w-44 flex-1 rounded border border-slate-300 px-2.5 py-1" [placeholder]="language.text('Add a private note…', 'เพิ่มบันทึกส่วนตัว…')" [ngModel]="draftNote(job.jobId)" (blur)="saveNote(job.jobId, draftPriority(job.jobId), $any($event.target).value)" />
                </div>
              </div>
              <div class="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                @if (job.status === 'ACTIVE') {
                  <a [routerLink]="['/jobs', job.jobId]" class="primary-action rounded-lg bg-[#174ea6] px-5 py-3 text-center text-sm font-bold text-white">{{ ('View job' | t) }}</a>
                }
                <button type="button" [disabled]="!!store.removing()" [attr.aria-label]="(('Remove' | t) + ' ') + job.title"
                  class="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-600 disabled:opacity-50" (click)="store.remove(job.jobId)">

                  {{ store.removing() === job.jobId ? (('Removing…' | t)) : (('Remove' | t)) }}
                </button>
                <button type="button" class="rounded-lg border px-4 py-2 text-xs font-semibold disabled:opacity-50"
                  [class]="isSelected(job.jobId) ? 'border-[#174ea6] bg-blue-50 text-[#174ea6]' : 'border-slate-300 text-slate-700'"
                  [disabled]="!isSelected(job.jobId) && selectedIds().length >= 3"
                  (click)="toggleCompare(job.jobId)">
                  {{ isSelected(job.jobId) ? language.text('Selected for compare', 'เลือกเปรียบเทียบแล้ว') : language.text('Compare', 'เปรียบเทียบ') }}
                </button>
              </div>
            </article>
          }
        </div>
        @if (!store.removing()) {
          <div class="mt-6"><app-pagination [page]="store.page()" [totalPages]="store.totalPages()" (pageChange)="store.load($event)" /></div>
        }
      } @else {
        <section class="card-surface px-6 py-14 text-center">
          <div aria-hidden="true" class="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-full bg-blue-50 text-2xl text-[#174ea6]">☆</div>
          <h2 class="text-xl font-bold">{{ ('Start your shortlist' | t) }}</h2>
          <p class="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">{{ ('Save jobs while browsing, then compare your opportunities here.' | t) }}</p>
          <a routerLink="/jobs" class="primary-action mt-6 inline-block rounded-lg bg-[#174ea6] px-6 py-3 text-sm font-bold text-white">{{ ('Explore jobs' | t) }}</a>
        </section>
      }
    </main>
  `,
})
export class SavedJobsComponent implements OnInit {
  protected readonly store = inject(SavedJobsStore);
  protected readonly language = inject(LanguageService);
  private readonly noteRepo = inject(SAVED_JOB_NOTE_REPOSITORY, { optional: true });
  protected readonly selectedIds = signal<string[]>([]);
  protected readonly comparing = signal(false);
  protected readonly notes = signal<Record<string, SavedJobNote>>({});
  protected readonly searchText = signal('');
  protected readonly priorityFilter = signal<'ALL' | SavedJobPriority>('ALL');
  protected readonly filteredJobs = computed(() => {
    const q = this.searchText().trim().toLowerCase();
    const prio = this.priorityFilter();
    return this.store.jobs().filter((job) => {
      if (q && !`${job.title} ${job.companyName} ${job.location ?? ''}`.toLowerCase().includes(q)) return false;
      if (prio !== 'ALL' && this.draftPriority(job.jobId) !== prio) return false;
      return true;
    });
  });
  protected readonly comparedJobs = computed(() =>
    this.store.jobs().filter(j => this.selectedIds().includes(j.jobId)),
  );

  ngOnInit(): void {
    void this.store.load(0);
    void this.loadNotes();
  }

  private async loadNotes(): Promise<void> {
    if (!this.noteRepo) return;
    try {
      const list = await firstValueFrom(this.noteRepo.listNotes());
      const map: Record<string, SavedJobNote> = {};
      for (const n of list) map[n.jobId] = n;
      this.notes.set(map);
    } catch {
      // ignore transient note load error
    }
  }

  protected noteFor(jobId: string): SavedJobNote | undefined {
    return this.notes()[jobId];
  }

  protected draftPriority(jobId: string): SavedJobPriority {
    return this.notes()[jobId]?.priority ?? 'MEDIUM';
  }

  protected draftNote(jobId: string): string {
    return this.notes()[jobId]?.note ?? '';
  }

  protected async saveNote(jobId: string, priority: SavedJobPriority, note: string): Promise<void> {
    if (!this.noteRepo) return;
    try {
      const saved = await firstValueFrom(this.noteRepo.saveNote(jobId, priority, note));
      this.notes.set({ ...this.notes(), [jobId]: saved });
    } catch {
      // ignore transient save error
    }
  }

  protected isSelected(jobId: string): boolean {
    return this.selectedIds().includes(jobId);
  }

  protected toggleCompare(jobId: string): void {
    const current = this.selectedIds();
    if (current.includes(jobId)) {
      const next = current.filter(id => id !== jobId);
      this.selectedIds.set(next);
      if (next.length < 2) this.comparing.set(false);
    } else if (current.length < 3) {
      this.selectedIds.set([...current, jobId]);
    }
  }

  protected clearSelection(): void {
    this.selectedIds.set([]);
    this.comparing.set(false);
  }

  protected exportCsv(): void {
    const rows = [
      ['Title', 'Company', 'Location', 'Status', 'Priority', 'Personal Note', 'Saved At'],
      ...this.filteredJobs().map((j) => [
        j.title,
        j.companyName,
        j.location ?? '',
        j.status,
        this.draftPriority(j.jobId),
        this.draftNote(j.jobId),
        j.savedAt,
      ]),
    ];
    const escape = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = rows.map((r) => r.map(escape).join(',')).join('\r\n');
    if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'saved-jobs.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  @HostListener('window:keydown.escape')
  protected onEscape(): void {
    if (this.comparing()) this.comparing.set(false);
  }
}
