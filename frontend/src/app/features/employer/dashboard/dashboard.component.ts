import { SystemMessagePipe } from '../../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LocaleNumberPipe } from '../../../core/i18n/locale-number.pipe';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { EMPLOYER_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { EmployerStats } from '../../../domain/hiring.model';
import { Job } from '../../../domain/job.model';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';

@Component({
  selector: 'app-employer-dashboard', standalone: true, imports: [SystemMessagePipe,TranslatePipe,LocaleNumberPipe,RouterLink,SkeletonComponent],
  template: `
    <main class="shell py-8">
      <div class="flex flex-wrap items-center justify-between gap-5">
        <div><p class="text-sm font-semibold text-blue-700">{{ ('Hiring overview' | t) }}</p><h1 class="mt-1 text-3xl font-bold">{{ ('Employer dashboard' | t) }}</h1></div>
        <a routerLink="/employer/post-job" class="rounded bg-pink-600 px-6 py-3 font-bold text-white">{{ ('Post a job' | t) }}</a>
      </div>
      <div class="mt-5 flex flex-wrap gap-3">
        <a routerLink="/employer/interviews" class="rounded-lg border px-4 py-3 text-sm font-bold">{{ ('Upcoming interviews →' | t) }}</a>
        <a routerLink="/employer/analytics" class="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-900">{{ ('Hiring analytics →' | t) }}</a>
        <a routerLink="/employer/team" class="rounded-lg border border-slate-300 px-4 py-3 text-sm font-bold">{{ language.text('Hiring team →', 'ทีมงานสรรหา →') }}</a>
        <a routerLink="/employer/candidates" class="rounded-lg border border-slate-300 px-4 py-3 text-sm font-bold">{{ language.text('Discover candidates →', 'ค้นหาผู้สมัคร →') }}</a>
        <a routerLink="/employer/settings" class="rounded-lg border border-slate-300 px-4 py-3 text-sm font-bold">{{ language.text('Company profile →', 'โปรไฟล์บริษัท →') }}</a>
      </div>
      @if (error()) { <p role="alert" class="mt-6 rounded bg-red-50 p-4 text-red-800">{{ (error() | systemMessage) }} <button class="underline" (click)="load()">{{ ('Retry' | t) }}</button></p> }
      @if (loading()) {
        <p role="status" class="sr-only">{{ ('Loading your hiring overview…' | t) }}</p>
        <div aria-hidden="true" class="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          @for (card of [1, 2, 3, 4]; track card) {
            <div class="card-surface p-5 space-y-3">
              <app-skeleton [height]="16" width="52%" />
              <app-skeleton [height]="36" width="38%" />
            </div>
          }
        </div>
        <section class="card-surface mt-8 p-6 space-y-4">
          <div class="flex items-center justify-between gap-3">
            <app-skeleton [height]="20" width="140px" />
            <app-skeleton [height]="16" width="128px" />
          </div>
          @for (row of [1, 2, 3]; track row) {
            <div class="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
              <div class="flex-1 space-y-2">
                <app-skeleton [height]="18" width="46%" />
                <app-skeleton [height]="14" width="30%" />
              </div>
              <app-skeleton [height]="16" width="116px" />
            </div>
          }
        </section>
      }
      @else if (stats()) {
        <section class="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          @for (metric of metrics(); track metric.label) { <article class="card-surface p-5"><p class="text-sm text-slate-500">{{ (metric.label | t) }}</p><p class="mt-3 text-3xl font-bold">{{ (metric.value | localNumber) }}</p></article> }
        </section>
        <section class="card-surface mt-8 p-6"><div class="flex items-center justify-between gap-3"><h2 class="font-bold">{{ language.text('Top jobs by applicants', 'ประกาศงานที่มีผู้สมัครสูงสุด') }}</h2><a routerLink="/employer/manage-jobs" class="text-sm font-semibold text-blue-800">{{ ('Manage all jobs →' | t) }}</a></div>
          @for (job of jobs(); track job.id) { <div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4"><div><p class="font-semibold">{{ job.title }}</p><p class="mt-1 text-xs text-slate-500">{{ (job.status | t) }} · {{ (job.applicants | localNumber) }} {{ ('applicants' | t) }}</p></div><a [routerLink]="['/employer/applicants',job.id]" class="text-sm font-semibold text-blue-800">{{ ('Review applicants' | t) }}</a></div> }
          @empty { <p class="mt-5 text-sm text-slate-500">{{ ('Create your first job to start receiving applications.' | t) }}</p> }
        </section>
      }
    </main>`,
})
export class EmployerDashboardComponent implements OnInit {
  private readonly repo = inject(EMPLOYER_REPOSITORY);
  protected readonly language = inject(LanguageService);
  protected readonly stats = signal<EmployerStats | null>(null);
  protected readonly jobs = signal<Job[]>([]);
  protected readonly error = signal('');
  protected readonly loading = signal(false);
  protected readonly metrics = computed(() => [
    { label: 'Open jobs', value: this.stats()?.openJobs ?? 0 },
    { label: 'Applications', value: this.stats()?.applicants ?? 0 },
    { label: 'In review', value: this.stats()?.reviewing ?? 0 },
    { label: 'Hired', value: this.stats()?.hired ?? 0 },
  ]);
  ngOnInit(): void { void this.load(); }
  protected async load(): Promise<void> {
    this.loading.set(true); this.error.set('');
    try {
      const [stats, jobs] = await Promise.all([firstValueFrom(this.repo.stats()), firstValueFrom(this.repo.jobs())]);
      this.stats.set(stats);
      this.jobs.set([...jobs].sort((a, b) => (b.applicants ?? 0) - (a.applicants ?? 0)).slice(0, 5));
    }
    catch { this.error.set('Unable to load your hiring overview.'); }
    finally { this.loading.set(false); }
  }
}
