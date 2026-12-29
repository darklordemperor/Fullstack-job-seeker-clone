import { SystemMessagePipe } from '../../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LocaleNumberPipe } from '../../../core/i18n/locale-number.pipe';
import { LocaleDatePipe } from '../../../core/i18n/locale-date.pipe';
import { LanguageService } from '../../../core/i18n/language.service';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { APPLICANT_TAG_NOTE_REPOSITORY } from '../../../core/di/repository.tokens';
import { ResumeDownloadComponent } from '../../../shared/ui/resume-download.component';

import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApplicationStatus } from '../../../domain/application.model';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';
import { ApplicantsStore } from './applicants.store';
import { ApplicationOffersPanelComponent } from './application-offers-panel.component';
import { EmployerScreeningAnswersComponent } from './employer-screening-answers.component';
import { ApplicantTagsPanelComponent } from './applicant-tags-panel.component';
import { ScorecardSummaryBadgeComponent } from './scorecard-summary-badge.component';
import { ApplicantLinksBadgesComponent } from './applicant-links-badges.component';
import { nextApplicationStatuses } from '../../../domain/application-transitions';

@Component({
  selector: 'app-applicants', standalone: true,
  providers: [ApplicantsStore],
  imports: [SystemMessagePipe,TranslatePipe,LocaleNumberPipe,LocaleDatePipe,PaginationComponent, FormsModule, RouterLink, ResumeDownloadComponent, SkeletonComponent, ApplicationOffersPanelComponent, EmployerScreeningAnswersComponent, ApplicantTagsPanelComponent, ScorecardSummaryBadgeComponent, ApplicantLinksBadgesComponent],
  template: `
    <main class="shell py-8">
      <a routerLink="/employer/manage-jobs" class="text-sm font-semibold text-blue-800">{{ ('← Manage jobs' | t) }}</a>
      <div class="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div><p class="text-sm font-semibold text-blue-700">{{ ('Hiring workspace' | t) }}</p><h1 class="mt-1 text-3xl font-bold">{{ ('Applicants' | t) }}</h1>
          <p class="mt-2 text-sm text-slate-600">{{ (total() | localNumber) }} {{ ('matching applications' | t) }}</p></div>
        <div class="flex flex-wrap items-end gap-3">
          <div class="inline-flex overflow-hidden rounded-md border border-slate-300 bg-white text-xs font-bold">
            <button type="button" class="px-3 py-2.5" [class.bg-blue-700]="viewMode() === 'list'" [class.text-white]="viewMode() === 'list'" (click)="viewMode.set('list')">
              {{ language.text('List', 'รายการ') }}
            </button>
            <button type="button" class="px-3 py-2.5" [class.bg-blue-700]="viewMode() === 'kanban'" [class.text-white]="viewMode() === 'kanban'" (click)="viewMode.set('kanban')">
              {{ language.text('Kanban', 'บอร์ด') }}
            </button>
          </div>
          <button type="button" class="min-h-11 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-blue-600" (click)="exportCsv()">
            {{ language.text('Export CSV', 'ส่งออก CSV') }}
          </button>
          @if (eligibleVisibleIds().length > 0) {
            <button type="button" class="min-h-11 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-blue-600" (click)="toggleSelectAllVisible()">
              {{ allVisibleSelected() ? language.text('Deselect all', 'ยกเลิกเลือกทั้งหมด') : language.text('Select all', 'เลือกทั้งหมด') }} ({{ eligibleVisibleIds().length }})
            </button>
          }
          <label class="grid gap-1 text-sm font-semibold">{{ language.text('Search applicant', 'ค้นหาผู้สมัคร') }}
            <input type="search" class="rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm" [placeholder]="language.text('Name or email…', 'ชื่อหรืออีเมล…')" [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)" />
          </label>
          @if (availableTags().length) {
            <label class="grid gap-1 text-sm font-semibold">{{ language.text('Filter by tag', 'กรองตามแท็ก') }}
              <select class="rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm" [ngModel]="selectedTag()" (ngModelChange)="selectedTag.set($event)">
                <option value="">{{ language.text('All tags', 'ทุกแท็ก') }}</option>
                @for (tag of availableTags(); track tag) { <option [value]="tag">{{ tag }}</option> }
              </select>
            </label>
          }
          <label class="grid gap-1 text-sm font-semibold">{{ ('Pipeline stage' | t) }}
            <select class="rounded-md border border-slate-300 bg-white px-4 py-3" [ngModel]="status()" (ngModelChange)="filter($event)">
              <option value="">{{ ('All stages' | t) }}</option><option value="SUBMITTED">{{ ('Submitted' | t) }}</option><option value="REVIEWING">{{ ('Reviewing' | t) }}</option>
              <option value="HIRED">{{ ('Hired' | t) }}</option><option value="REJECTED">{{ ('Rejected' | t) }}</option>
              <option value="WITHDRAWN">{{ ('Withdrawn' | t) }}</option>
            </select>
          </label>
        </div>
      </div>
      @if (selectedIds().size > 0) {
        <form class="card-surface mt-4 flex flex-wrap items-end gap-3 border-blue-200 bg-blue-50/40 p-4" (ngSubmit)="applyBulk()">
          <span class="text-sm font-bold text-blue-900">{{ selectedIds().size }} {{ language.text('selected', 'รายการที่เลือก') }}</span>
          <select name="bulkStatus" class="rounded border bg-white px-3 py-2 text-sm" [ngModel]="bulkStatus()" (ngModelChange)="bulkStatus.set($event)">
            <option value="REVIEWING">{{ ('Reviewing' | t) }}</option>
            <option value="HIRED">{{ ('Hired' | t) }}</option>
            <option value="REJECTED">{{ ('Rejected' | t) }}</option>
          </select>
          <input type="text" name="bulkReason" required maxlength="1000" class="min-w-48 flex-1 rounded border bg-white px-3 py-2 text-sm"
            [placeholder]="language.text('Internal note for bulk update', 'หมายเหตุภายในสำหรับการอัปเดตแบบกลุ่ม')"
            [ngModel]="bulkReason()" (ngModelChange)="bulkReason.set($event)" />
          <button type="submit" class="rounded bg-blue-800 px-4 py-2 text-sm font-bold text-white disabled:opacity-50" [disabled]="saving() || !bulkReason().trim()">
            {{ language.text('Apply bulk update', 'อัปเดตที่เลือก') }}
          </button>
          <button type="button" class="rounded border bg-white px-3 py-2 text-sm" (click)="clearSelection()">{{ language.text('Clear', 'ล้าง') }}</button>
        </form>
      }
      @if (bulkSummary()) {
        <p role="status" class="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800">{{ bulkSummary() }}</p>
      }
      @if (error()) { <div role="alert" class="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">{{ (error() | systemMessage) }} <button class="ml-3 underline" (click)="load(page())">{{ ('Retry' | t) }}</button></div> }
      @if (viewMode() === 'kanban' && !loading()) {
        <section class="mt-6 grid gap-4 md:grid-cols-3 xl:grid-cols-5" [attr.aria-label]="language.text('Applicant pipeline board', 'บอร์ดสถานะผู้สมัคร')">
          @for (stage of kanbanStages; track stage) {
            <div class="card-surface flex flex-col bg-slate-50/70 p-3">
              <header class="mb-3 flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <h2 class="text-xs font-bold uppercase tracking-wide text-slate-700">{{ stage | t }}</h2>
                <span class="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-900">{{ kanbanColumn(stage).length | localNumber }}</span>
              </header>
              <div class="space-y-2.5">
                @for (applicant of kanbanColumn(stage); track applicant.id) {
                  <button type="button" class="w-full rounded-lg border border-slate-200 bg-white p-3 text-left shadow-xs transition hover:border-blue-600"
                    [class.ring-2]="detail()?.application?.id === applicant.id"
                    [class.ring-blue-600]="detail()?.application?.id === applicant.id"
                    (click)="openFromKanban(applicant.id)">
                    <p class="truncate text-sm font-bold text-slate-900">{{ applicant.applicantName || (('Applicant' | t)) }}</p>
                    <p class="mt-0.5 truncate text-xs text-slate-500">{{ applicant.applicantEmail }}</p>
                    <p class="mt-2 text-[11px] text-slate-400">{{ applicant.appliedAt | localDate:'mediumDate' }}</p>
                  </button>
                } @empty {
                  <p class="py-4 text-center text-xs text-slate-400">{{ language.text('Empty', 'ไม่มีรายการ') }}</p>
                }
              </div>
            </div>
          }
        </section>
      }
      @if (viewMode() === 'list') {
      <section class="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(280px,1fr)_minmax(0,1.4fr)]" [attr.aria-busy]="loading()">
        <div class="space-y-3">
          @if (loading()) {
            <p role="status" class="sr-only">{{ ('Loading applicants…' | t) }}</p>
            @for (row of [1, 2, 3, 4]; track row) {
              <div class="card-surface p-5 space-y-3">
                <app-skeleton [height]="18" width="58%" />
                <app-skeleton [height]="14" width="72%" />
                <app-skeleton [height]="24" width="88px" rounded="full" />
                <app-skeleton [height]="12" width="44%" />
              </div>
            }
          }
          @else {
            @for (applicant of visibleApplicants(); track applicant.id) {
              <div class="card-surface flex items-start gap-3 p-5 hover:border-blue-600" [class.border-blue-600]="detail()?.application?.id === applicant.id">
                @if (applicant.status === 'SUBMITTED' || applicant.status === 'REVIEWING') {
                  <input type="checkbox" class="mt-1 h-4 w-4" [checked]="selectedIds().has(applicant.id)" (change)="toggleSelect(applicant.id)" [attr.aria-label]="language.text('Select applicant', 'เลือกผู้สมัคร')" />
                }
                <button class="block flex-1 text-left focus-visible:outline-2 focus-visible:outline-blue-700" (click)="review(applicant.id)">
                  <span class="block text-base font-bold">{{ applicant.applicantName || (('Applicant' | t)) }}</span>
                  <span class="mt-1 block break-all text-sm text-slate-500">{{ applicant.applicantEmail }}</span>
                  <span class="mt-4 inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">{{ (applicant.status | t) }}</span>
                  @if (tagsFor(applicant.id).length) {
                    <span class="mt-2 flex flex-wrap gap-1">
                      @for (t of tagsFor(applicant.id); track t) {
                        <span class="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">#{{ t }}</span>
                      }
                    </span>
                  }
                  <span class="mt-3 block text-xs text-slate-500">{{ ('Applied' | t) }} {{ applicant.appliedAt | localDate:'mediumDate' }}</span>
                </button>
              </div>
            } @empty { @if (!error()) { <div class="card-surface p-8 text-center"><h2 class="font-bold">{{ ('No applicants in this stage' | t) }}</h2><p class="mt-2 text-sm text-slate-500">{{ ('Applications will appear here when candidates apply.' | t) }}</p></div> } }
          }
          <app-pagination [page]="page()" [totalPages]="totalPages()" (pageChange)="load($event)" />
        </div>
        <aside class="card-surface p-6" aria-live="polite">
          @if (reviewLoading()) {
            <p role="status" class="sr-only">{{ ('Loading submitted profile…' | t) }}</p>
            <div class="space-y-4">
              <app-skeleton [height]="24" width="48%" />
              <app-skeleton [height]="16" width="34%" />
              <div class="space-y-2 pt-2">
                <app-skeleton [height]="14" width="100%" />
                <app-skeleton [height]="14" width="90%" />
                <app-skeleton [height]="14" width="70%" />
              </div>
              <div class="flex flex-wrap gap-2 pt-1">
                <app-skeleton [height]="24" width="72px" rounded="full" />
                <app-skeleton [height]="24" width="84px" rounded="full" />
                <app-skeleton [height]="24" width="68px" rounded="full" />
              </div>
              <div class="space-y-2 pt-4">
                <app-skeleton [height]="18" width="32%" />
                <app-skeleton [height]="14" width="62%" />
                <app-skeleton [height]="14" width="54%" />
              </div>
            </div>
          }
          @else if (detail(); as current) {
            <h2 class="text-xl font-bold">{{ current.application.applicantName || (('Applicant' | t)) }}</h2>
            <p class="mt-1 text-sm text-slate-500">{{ current.application.jobTitle }}</p>
              <a routerLink="/employer/messages" [queryParams]="{applicationId:current.application.id}" class="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-blue-800 underline">{{ ('Messages' | t) }}</a>
            <app-scorecard-summary-badge [applicationId]="current.application.id" />
            <app-applicant-links-badges [applicationId]="current.application.id" />
            @if (current.resume; as resume) { <div class="mt-4"><p class="mb-2 text-xs font-semibold text-slate-600">{{ ('PDF preserved at submission' | t) }}</p><app-resume-download [resume]="resume" [applicationId]="current.application.id" [employer]="true" /></div> }
            @if (current.submission; as submission) {
              <p class="mt-5 text-xs font-semibold uppercase tracking-wide text-blue-700">{{ ('Profile submitted' | t) }} {{ submission.capturedAt | localDate:'mediumDate' }}</p>
              <p class="mt-3 whitespace-pre-line text-sm leading-6">{{ submission.profile.summary || (('No summary supplied.' | t)) }}</p>
              <p class="mt-3 break-all text-sm text-slate-600">{{ submission.applicantEmail }} · {{ submission.profile.phone || (('No phone supplied' | t)) }}</p>
              <div class="mt-4 flex flex-wrap gap-2">@for (skill of submission.profile.skills; track $index) { <span class="rounded-full bg-slate-100 px-3 py-1 text-xs">{{ skill.name }}</span> }</div>
              @if (submission.profile.resumeUrl) { <a [href]="submission.profile.resumeUrl" target="_blank" rel="noopener noreferrer" class="mt-5 inline-block font-semibold text-blue-700 underline">{{ ('Open submitted résumé link' | t) }}</a> }
              @for (experience of submission.profile.workExperiences; track $index) { <p class="mt-3 text-sm"><strong>{{ experience.title }}</strong>  · {{ experience.company }}</p> }
              @for (education of submission.profile.educations; track $index) { <p class="mt-3 text-sm">{{ education.degree }} · {{ education.institution }}</p> }
            } @else { <p class="mt-5 rounded bg-amber-50 p-3 text-sm">{{ ('This older application has no submitted-profile snapshot.' | t) }}</p> }
            @if (current.application.status === 'SUBMITTED' || current.application.status === 'REVIEWING') {
              <a routerLink="/employer/interviews" [queryParams]="{ applicationId: current.application.id }" class="mt-5 inline-block rounded border border-blue-800 px-4 py-3 text-sm font-bold text-blue-800">{{ ('Schedule interview' | t) }}</a>
            }
            <h3 class="mt-7 font-bold">{{ ('Status history' | t) }}</h3>
            <ol class="mt-3 space-y-3 border-l-2 border-blue-100 pl-4">
              @for (event of current.timeline; track event.id) {
                <li class="text-sm"><strong>{{ (event.toStatus | t) }}</strong><span class="ml-2 text-xs text-slate-500">{{ event.createdAt | localDate:'short' }}</span>
                  @if (event.internalNote) { <p class="mt-1 whitespace-pre-line text-slate-600">{{ event.internalNote }}</p> }
                </li>
              } @empty { <li class="text-sm text-slate-500">{{ ('No historical events recorded.' | t) }}</li> }
            </ol>
            @if (nextStatuses(current.application.status).length) {
              <form class="mt-6 grid gap-3 border-t pt-5" (ngSubmit)="move()">
                <label class="grid gap-1 text-sm font-semibold">{{ ('Next stage' | t) }}
                  <select name="nextStatus" required class="rounded border p-3" [ngModel]="nextStatus()" (ngModelChange)="nextStatus.set($event)">
                    <option value="">{{ ('Select stage' | t) }}</option>@for (next of nextStatuses(current.application.status); track next) { <option [value]="next">{{ next | t }}</option> }
                  </select>
                </label>
                <label class="grid gap-1 text-sm font-semibold">{{ ('Internal note' | t) }}
                  <textarea name="reason" required maxlength="2000" class="min-h-24 rounded border p-3" [ngModel]="reason()" (ngModelChange)="reason.set($event)"></textarea>
                </label>
                <p class="text-xs text-slate-500">{{ ('Only your hiring team can see this note.' | t) }}</p>
                <button class="rounded-md bg-blue-800 px-5 py-3 text-sm font-bold text-white disabled:opacity-50" [disabled]="saving() || !nextStatus() || !reason().trim()">{{ ('Update stage' | t) }}</button>
              </form>
            }
            <app-application-offers-panel [applicationId]="current.application.id" [status]="current.application.status" />
            <app-employer-screening-answers [applicationId]="current.application.id" />
            <app-applicant-tags-panel [applicationId]="current.application.id" />
          } @else { <h2 class="font-bold">{{ ('Select an applicant' | t) }}</h2><p class="mt-2 text-sm text-slate-500">{{ ('Review their submitted profile and move them through your hiring process.' | t) }}</p> }
        </aside>
      </section>
      }
    </main>`,
})
export class ApplicantsComponent implements OnInit {
  private readonly store = inject(ApplicantsStore);
  private readonly route = inject(ActivatedRoute);
  private readonly tagRepo = inject(APPLICANT_TAG_NOTE_REPOSITORY, { optional: true });
  protected readonly language = inject(LanguageService);
  private readonly jobId = this.route.snapshot.paramMap.get('id')!;
  protected readonly applicants = this.store.applicants;
  protected readonly searchQuery = signal('');
  protected readonly selectedTag = signal('');
  protected readonly jobTags = signal<Record<string, string[]>>({});
  protected readonly availableTags = computed(() => {
    const unique = new Set<string>();
    for (const list of Object.values(this.jobTags())) {
      for (const tag of list) unique.add(tag);
    }
    return Array.from(unique).sort();
  });
  protected readonly visibleApplicants = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const tag = this.selectedTag();
    return this.applicants().filter(a => {
      if (q && !(a.applicantName ?? '').toLowerCase().includes(q) && !(a.applicantEmail ?? '').toLowerCase().includes(q)) return false;
      if (tag && !(this.jobTags()[a.id] ?? []).includes(tag)) return false;
      return true;
    });
  });
  protected readonly detail = this.store.detail;
  protected readonly status = this.store.status;
  protected readonly page = this.store.page;
  protected readonly total = this.store.total;
  protected readonly totalPages = this.store.totalPages;
  protected readonly loading = this.store.loading;
  protected readonly reviewLoading = this.store.reviewLoading;
  protected readonly saving = this.store.saving;
  protected readonly error = this.store.error;
  protected readonly nextStatus = signal<ApplicationStatus | ''>('');
  protected readonly reason = signal('');
  protected readonly nextStatuses = nextApplicationStatuses;
  protected readonly selectedIds = signal<Set<string>>(new Set());
  protected readonly viewMode = signal<'list' | 'kanban'>('list');
  protected readonly kanbanStages: ApplicationStatus[] = ['SUBMITTED', 'REVIEWING', 'HIRED', 'REJECTED', 'WITHDRAWN'];
  protected readonly bulkStatus = signal<ApplicationStatus>('REVIEWING');
  protected readonly bulkReason = signal('');
  protected readonly bulkSummary = signal('');
  protected readonly eligibleVisibleIds = computed(() =>
    this.visibleApplicants()
      .filter((a) => a.status === 'SUBMITTED' || a.status === 'REVIEWING')
      .map((a) => a.id),
  );
  protected readonly allVisibleSelected = computed(() => {
    const ids = this.eligibleVisibleIds();
    const sel = this.selectedIds();
    return ids.length > 0 && ids.every((id) => sel.has(id));
  });
  ngOnInit(): void {
    void this.load(0);
    void this.loadJobTags();
    const applicationId=this.route.snapshot.queryParamMap?.get('applicationId');
    if (applicationId) void this.review(applicationId);
  }
  private async loadJobTags(): Promise<void> {
    if (!this.tagRepo?.listJobTags) return;
    try {
      this.jobTags.set(await firstValueFrom(this.tagRepo.listJobTags(this.jobId)));
    } catch {
      // ignore transient tag lookup failure
    }
  }
  protected tagsFor(applicationId: string): string[] {
    return this.jobTags()[applicationId] ?? [];
  }
  protected filter(status: string): void {
    this.clearForm();
    this.clearSelection();
    void this.store.filter(this.jobId, status);
  }
  protected load(page: number): Promise<void> { return this.store.load(this.jobId, page); }
  protected review(id: string): Promise<void> { this.clearForm(); return this.store.review(id); }
  protected kanbanColumn(stage: ApplicationStatus) {
    return this.visibleApplicants().filter((a) => a.status === stage);
  }
  protected openFromKanban(id: string): void {
    this.viewMode.set('list');
    void this.review(id);
  }
  protected toggleSelect(id: string): void {
    const next = new Set(this.selectedIds());
    if (next.has(id)) next.delete(id); else next.add(id);
    this.selectedIds.set(next);
  }
  protected toggleSelectAllVisible(): void {
    const ids = this.eligibleVisibleIds();
    if (this.allVisibleSelected()) {
      this.selectedIds.set(new Set());
      return;
    }
    this.selectedIds.set(new Set(ids));
  }
  protected clearSelection(): void { this.selectedIds.set(new Set()); this.bulkReason.set(''); }
  protected async applyBulk(): Promise<void> {
    const selected = this.selectedIds();
    const items = this.applicants()
      .filter(a => selected.has(a.id))
      .map(a => ({ applicationId: a.id, expectedStatus: a.status }));
    const res = await this.store.bulkMove(this.jobId, items, this.bulkStatus(), this.bulkReason());
    if (res) {
      this.bulkSummary.set(
        res.failed > 0
          ? this.language.text(
              `Updated ${res.updated} applicant(s); ${res.failed} skipped due to stage conflict.`,
              `อัปเดตสำเร็จ ${res.updated} รายการ และข้าม ${res.failed} รายการเนื่องจากสถานะไม่ตรงเงื่อนไข`,
            )
          : this.language.text(
              `Updated ${res.updated} applicant(s) successfully.`,
              `อัปเดตผู้สมัคร ${res.updated} รายการเรียบร้อยแล้ว`,
            ),
      );
      this.clearSelection();
    }
  }
  protected async exportCsv(): Promise<void> {
    const blob = await this.store.exportCsv(this.jobId);
    if (!blob || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `applicants-${this.jobId}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
  protected async move(): Promise<void> {
    const selected = this.detail()?.application.id;
    const next = this.nextStatus(), reason = this.reason();
    const saved = await this.store.move(this.jobId, next, reason);
    if (saved && this.detail()?.application.id === selected && this.nextStatus() === next && this.reason() === reason) this.clearForm();
  }
  private clearForm(): void { this.nextStatus.set(''); this.reason.set(''); }
}
