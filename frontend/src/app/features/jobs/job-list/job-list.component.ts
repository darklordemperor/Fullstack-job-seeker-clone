import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LocaleNumberPipe } from '../../../core/i18n/locale-number.pipe';
import { Component, computed, effect, HostListener, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Job, JobFilter } from '../../../domain/job.model';
import { JobActionsComponent } from '../job-actions.component';
import { ShellUiService } from '../../../core/layout/shell-ui.service';
import { SalaryRangePipe } from '../../../shared/pipes/salary-range.pipe';
import { TimeAgoPipe } from '../../../shared/pipes/time-ago.pipe';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { JobFilterComponent } from './job-filter/job-filter.component';
import { JobListStore } from './job-list.store';
import { AuthStore } from '../../../core/auth/auth.store';
import { jobFilterParams,jobFiltersFromParams } from '../../../domain/job-search.rules';
import { LanguageService } from '../../../core/i18n/language.service';
import { RecentlyViewedJobsService } from '../../../core/jobs/recently-viewed-jobs.service';
import { jobAttributeLabel } from '../../../shared/ui/job-arrangement-fields.component';

@Component({
  selector: 'app-job-list',
  standalone: true,
  imports: [TranslatePipe,LocaleNumberPipe,JobFilterComponent, PaginationComponent, SalaryRangePipe, SkeletonComponent, TimeAgoPipe, JobActionsComponent, RouterLink],
  providers: [JobListStore],
  template: `
    <app-job-filter [filters]="store.filters()" (search)="search($event)" />
    @if (recentJobs.items().length) {
      <section class="shell pt-4" [attr.aria-label]="language.text('Recently viewed jobs', 'งานที่เพิ่งเปิดดู')">
        <div class="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs">
          <span class="font-bold text-slate-600">{{ language.text('Recently viewed:', 'เพิ่งเปิดดู:') }}</span>
          @for (item of recentJobs.items(); track item.id) {
            <a [routerLink]="['/jobs', item.id]" class="rounded-full bg-slate-100 px-3 py-1 font-semibold text-blue-800 hover:bg-blue-50">{{ item.title }}</a>
          }
          <button type="button" class="ml-auto text-slate-500 underline" (click)="recentJobs.clear()">{{ language.text('Clear', 'ล้าง') }}</button>
        </div>
      </section>
    }
    <main class="shell grid items-start gap-7 py-5 lg:grid-cols-[360px_minmax(0,1fr)]">
      <section class="space-y-3">
        <div class="flex items-center justify-between gap-3">
          <span class="rounded-full border border-[#174ea6] px-4 py-2 text-sm font-semibold text-[#174ea6]">{{ ('All jobs' | t) }}</span>
          <span class="text-xs font-semibold text-slate-500">{{ queryError()?'—':(store.totalElements() | localNumber) }} {{ ('opportunities' | t) }}</span>
        </div>
        <article class="card-surface p-4">
          @if(auth.isJobSeeker()&&!queryError()) {
            <a routerLink="/job-seeker/saved-searches" [queryParams]="savedSearchParams()" class="mb-3 inline-flex min-h-11 items-center text-sm font-semibold text-blue-800 underline">{{ ('Save this search & create alerts' | t) }}</a>
          }
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="text-sm font-bold">{{ ('Make your next application count' | t) }}</p>
              <p class="mt-1 text-xs leading-5 text-slate-500">{{ ('Update your profile before applying. Employers receive the details you submit.' | t) }}</p>
            </div>
          </div>
        </article>
        @if(queryError()){<p role="alert" class="card-surface p-5 text-red-800">{{ (queryError() | t) }}</p>}
        @else if (store.loading()) {
          <p role="status" class="sr-only">{{ ('Loading jobs…' | t) }}</p>
          @for (row of [1, 2, 3, 4]; track row) {
            <div aria-hidden="true" class="card-surface p-4 space-y-3">
              <div class="flex justify-between gap-4">
                <div class="flex-1 space-y-2">
                  <app-skeleton [height]="18" width="75%" />
                  <app-skeleton [height]="14" width="45%" />
                </div>
                <app-skeleton [height]="48" width="48px" />
              </div>
              <app-skeleton [height]="20" width="96px" />
              <app-skeleton [height]="14" width="55%" />
              <app-skeleton [height]="14" width="65%" />
              <div class="space-y-2 pt-1">
                <app-skeleton [height]="12" width="100%" />
                <app-skeleton [height]="12" width="88%" />
              </div>
            </div>
          }
        } @else if (store.error()) {
          <div role="alert" class="card-surface border-red-200 p-5 text-red-800">{{ ('Unable to load jobs.' | t) }} <button class="underline" (click)="store.loadData(store.filters())">{{ ('Retry' | t) }}</button></div>
        } @else {
          @for (job of store.jobs(); track job.id) {
            <article
              class="card-surface cursor-pointer p-4 transition hover:border-[#174ea6] hover:shadow-md"
              [class.border-[#174ea6]]="store.selected()?.id === job.id"
              [class.ring-1]="store.selected()?.id === job.id"
              [class.ring-[#174ea6]]="store.selected()?.id === job.id"
              (click)="store.select(job)"
              tabindex="0" (keydown.enter)="store.select(job)"
            >
              <div class="flex justify-between gap-4">
                <div>
                  <h2 class="text-sm font-bold leading-5 text-[#3b1b91]"><a [routerLink]="['/jobs', job.id]">{{ job.title }}</a></h2>
                  <p class="mt-1 text-xs font-semibold text-slate-800"><a [routerLink]="['/companies',job.employerId]" class="underline">{{ job.companyName }}</a></p>
                </div>
                <div class="grid h-12 w-12 shrink-0 place-items-center rounded-md bg-emerald-50 text-sm font-black text-emerald-700">{{ job.companyName?.slice(0, 3) }}</div>
              </div>
              <span class="mt-3 inline-flex rounded bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">{{ ('Actively hiring' | t) }}</span>
              <p class="mt-3 text-xs text-slate-600">{{ job.location }}</p>
              <p class="mt-2 text-xs text-slate-600">{{ label(job.employmentType) }} · {{ label(job.workMode) }}</p>
              <p class="mt-2 text-xs font-semibold text-slate-700">{{ { min: job.salaryMin, max: job.salaryMax, currency: job.salaryCurrency ?? 'THB' } | salaryRange }}</p>
              <p class="mt-3 line-clamp-3 text-xs leading-5 text-slate-600">{{ job.description }}</p>
              <div class="mt-4 flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>{{ job.createdAt | timeAgo }}</span>
                <div class="flex items-center gap-3">
                  <button type="button" class="font-semibold text-slate-700 underline hover:text-blue-800" (click)="openQuickView(job, $event)">
                    {{ language.text('Quick view', 'ดูด่วน') }}
                  </button>
                  <a [routerLink]="['/jobs', job.id]" class="font-semibold text-blue-800">{{ ('View job →' | t) }}</a>
                </div>
              </div>
            </article>
          } @empty {
            <article class="card-surface p-6 text-center">
              <h2 class="font-bold">{{ ('No matching jobs found' | t) }}</h2>
              <p class="mt-2 text-sm text-slate-500">{{ ('Try a broader keyword or another location.' | t) }}</p>
            </article>
          }
        }
        @if(!queryError()){<app-pagination [page]="store.page()" [totalPages]="store.totalPages()" (pageChange)="changePage($event)" />}
      </section>

      @if (store.loading() && !queryError()) {
        <section class="sticky hidden rounded-lg border border-slate-200 bg-white p-7 shadow-sm lg:block" [style.top.px]="shell.detailTop()">
          <div class="space-y-4">
            <app-skeleton [height]="56" width="112px" />
            <app-skeleton [height]="22" width="110px" />
            <app-skeleton [height]="28" width="70%" />
            <app-skeleton [height]="16" width="38%" />
            <div class="space-y-3 border-b border-slate-100 pb-5 pt-2">
              <app-skeleton [height]="16" width="45%" />
              <app-skeleton [height]="16" width="52%" />
              <app-skeleton [height]="16" width="40%" />
            </div>
            <div class="flex gap-3 pt-1">
              <app-skeleton [height]="44" width="132px" rounded="lg" />
              <app-skeleton [height]="44" width="112px" rounded="lg" />
            </div>
            <div class="space-y-3 pt-6">
              <app-skeleton [height]="22" width="160px" />
              <app-skeleton [height]="14" width="100%" />
              <app-skeleton [height]="14" width="94%" />
              <app-skeleton [height]="14" width="90%" />
              <app-skeleton [height]="14" width="76%" />
            </div>
          </div>
        </section>
      } @else if (selectedJob(); as job) {
        <section class="sticky hidden overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-sm lg:block" [style.top.px]="shell.detailTop()" [style.max-height]="'calc(100vh - ' + (shell.detailTop() + 16) + 'px)'">
          <article class="p-7">
            <div class="flex items-start justify-between gap-4">
              <div class="grid h-14 w-28 place-items-center rounded-md bg-emerald-50 text-2xl font-black text-emerald-700">{{ job.companyName?.slice(0, 4) }}</div>
            </div>
            <span class="mt-5 inline-flex rounded bg-fuchsia-50 px-2 py-1 text-[10px] font-bold text-fuchsia-700">{{ ('Open opportunity' | t) }}</span>
            <h1 class="mt-3 max-w-2xl text-xl font-bold leading-snug">{{ job.title }}</h1>
            <p class="mt-1 text-sm font-semibold text-slate-700"><a [routerLink]="['/companies',job.employerId]" class="underline">{{ job.companyName }}</a></p>
            <div class="mt-5 grid gap-3 border-b border-slate-100 pb-5 text-sm text-slate-600">
              <span>⌖ {{ job.location }}</span>
              <span>{{ label(job.employmentType) }} · {{ label(job.workMode) }}</span>
              <span>▤ {{ { min: job.salaryMin, max: job.salaryMax, currency: job.salaryCurrency ?? 'THB' } | salaryRange }}</span>
            </div>
            <div class="mt-5"><app-job-actions [jobId]="job.id" /></div>
          </article>
          <section class="p-7 text-sm leading-6 text-slate-700">
            <h2 class="text-lg font-bold text-slate-900">{{ ('About the role' | t) }}</h2>
            <p class="mt-3 whitespace-pre-line">{{ job.description }}</p>
          </section>
        </section>
      }
    </main>

    @if (quickViewJob(); as qJob) {
      <div class="fixed inset-0 z-50 flex justify-end bg-slate-900/40" role="dialog" aria-modal="true" [attr.aria-label]="qJob.title" (click)="closeQuickView()">
        <aside class="flex h-full w-full max-w-lg flex-col overflow-y-auto bg-white shadow-2xl" (click)="$event.stopPropagation()">
          <header class="flex items-start justify-between gap-3 border-b border-slate-200 p-6">
            <div>
              <p class="text-xs font-semibold text-blue-800">{{ qJob.companyName }}</p>
              <h2 class="mt-1 text-xl font-bold text-slate-900">{{ qJob.title }}</h2>
              <p class="mt-1 text-xs text-slate-600">{{ qJob.location }} · {{ label(qJob.employmentType) }} · {{ label(qJob.workMode) }}</p>
              <p class="mt-2 text-sm font-semibold text-slate-900">{{ { min: qJob.salaryMin, max: qJob.salaryMax, currency: qJob.salaryCurrency ?? 'THB' } | salaryRange }}</p>
            </div>
            <button type="button" class="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50" (click)="closeQuickView()">
              {{ language.text('Close', 'ปิด') }}
            </button>
          </header>
          <div class="border-b border-slate-100 px-6 py-4">
            <app-job-actions [jobId]="qJob.id" />
          </div>
          <div class="flex-1 p-6 text-sm leading-6 text-slate-700">
            <h3 class="font-bold text-slate-900">{{ ('About the role' | t) }}</h3>
            <p class="mt-2 whitespace-pre-line">{{ qJob.description }}</p>
            <div class="mt-6 border-t border-slate-100 pt-4">
              <a [routerLink]="['/jobs', qJob.id]" (click)="closeQuickView()" class="text-sm font-bold text-blue-800 underline">
                {{ language.text('Open full job page →', 'เปิดหน้าประกาศงานเต็ม →') }}
              </a>
            </div>
          </div>
        </aside>
      </div>
    }
  `,
})
export class JobListComponent {
  protected readonly auth=inject(AuthStore);
  protected readonly store = inject(JobListStore);
  protected readonly shell = inject(ShellUiService);
  protected readonly language=inject(LanguageService);
  protected readonly recentJobs = inject(RecentlyViewedJobsService);
  protected readonly queryError=signal<string|null>(null);
  protected readonly quickViewJob = signal<Job | null>(null);
  protected readonly selectedJob=computed(()=>this.queryError()?null:this.store.selected());
  protected readonly savedSearchParams=computed(()=>({...jobFilterParams(this.store.filters()),page:null}));
  protected label(value:string|null|undefined):string{return jobAttributeLabel(value,this.language);}

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly params = toSignal(this.route.queryParamMap);
  constructor() {
    effect(() => {
      const params = this.params();
      if(!params)return;
      const parsed=jobFiltersFromParams(params);this.queryError.set(parsed.error);
      if(!parsed.error)untracked(() => this.store.loadData(parsed.filters));
    });
  }
  protected search(filters: JobFilter): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: jobFilterParams(filters) });
  }
  protected changePage(page: number): void { this.search({ ...this.store.filters(), page }); }
  protected openQuickView(job: Job, event: Event): void {
    event.stopPropagation();
    this.store.select(job);
    this.quickViewJob.set(job);
  }
  protected closeQuickView(): void {
    this.quickViewJob.set(null);
  }
  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.quickViewJob()) this.closeQuickView();
  }
}
