import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LocaleNumberPipe } from '../../../core/i18n/locale-number.pipe';
import { LanguageService } from '../../../core/i18n/language.service';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { EMPLOYER_REPOSITORY } from '../../../core/di/repository.tokens';
import { Job, JobStatus } from '../../../domain/job.model';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';

@Component({
  selector: 'app-manage-jobs',
  standalone: true,
  imports: [TranslatePipe,LocaleNumberPipe,RouterLink,SkeletonComponent],
  template: `
    <main class="shell py-8">
      <h1 class="text-2xl font-bold">{{ ('Manage jobs' | t) }}</h1>
      @if (loading()) {
        <p class="sr-only" role="status">{{ ('Loading jobs…' | t) }}</p>
        <div aria-hidden="true" class="mt-6 grid gap-4">
          @for (row of [1, 2, 3, 4]; track row) {
            <div class="card-surface flex flex-wrap items-center justify-between gap-4 p-5">
              <div class="flex-1 space-y-2">
                <app-skeleton [height]="20" width="52%" />
                <app-skeleton [height]="16" width="32%" />
              </div>
              <div class="flex flex-wrap gap-2">
                <app-skeleton [height]="38" width="84px" />
                <app-skeleton [height]="38" width="84px" />
                <app-skeleton [height]="38" width="96px" />
              </div>
            </div>
          }
        </div>
      }
      @if (error()) { <p class="mt-6 text-red-700" role="alert">{{ ('Unable to load jobs.' | t) }} <button class="underline" (click)="loadJobs()">{{ ('Retry' | t) }}</button></p> }
      @if (!loading() && !error() && jobs().length === 0) { <p class="mt-6">{{ ('No jobs yet.' | t) }} <a routerLink="/employer/post-job" class="underline">{{ ('Post your first job' | t) }}</a></p> }
      <div class="mt-6 grid gap-4">
        @for (job of jobs(); track job.id) {
          <article class="card-surface flex items-center justify-between p-5">
            <div>
              <h2 class="font-bold">{{ job.title }}</h2>
              <p class="mt-1 text-sm text-slate-600">{{ (job.applicants | localNumber) }} {{ ('applicants ·' | t) }} {{ (job.status | t) }}</p>
            </div>
            <div class="flex flex-wrap gap-2">
              <a [routerLink]="['/employer/jobs', job.id, 'edit']" class="rounded border border-slate-300 px-4 py-2 text-sm font-semibold">{{ ('Edit job' | t) }}</a>
              @if (job.status !== 'ACTIVE') {
                <button type="button" class="rounded border border-slate-300 px-4 py-2 text-sm font-semibold" (click)="setStatus(job, 'ACTIVE')">{{ ('Publish' | t) }}</button>
              } @else {
                <button type="button" class="rounded border border-slate-300 px-4 py-2 text-sm font-semibold" (click)="setStatus(job, 'CLOSED')">{{ ('Close' | t) }}</button>
              }
              <a [routerLink]="['/employer/applicants', job.id]" class="rounded border border-slate-300 px-4 py-2 text-sm font-semibold">{{ ('Applicants' | t) }}</a>
              <button type="button" class="rounded border border-slate-300 px-3 py-2 text-sm font-semibold" (click)="cloneJob(job)">{{ language.text('Clone', 'คัดลอก') }}</button>
              <button type="button" class="rounded border border-blue-700 px-3 py-2 text-sm font-semibold text-blue-800" (click)="renewJob(job)">{{ language.text('Renew 30d', 'ต่ออายุ 30 วัน') }}</button>
            </div>
          </article>
        }
      </div>
    </main>
  `,
})
export class ManageJobsComponent implements OnInit {
  private readonly repository = inject(EMPLOYER_REPOSITORY);
  private readonly toast = inject(ToastService);
  protected readonly language = inject(LanguageService);
  protected readonly jobs = signal<Job[]>([]);
  protected readonly error = signal(false);
  protected readonly loading = signal(false);

  ngOnInit(): void {
    void this.loadJobs();
  }

  protected async setStatus(job: Job, status: JobStatus): Promise<void> {
    try {
      await firstValueFrom(this.repository.updateJobStatus(job.id, status));
      this.toast.success(status === 'ACTIVE' ? 'Job published for job seekers' : 'Job closed');
      await this.loadJobs();
    } catch (error) {
      this.toast.error(error instanceof Error ? error.message : 'Unable to update job status');
    }
  }

  protected async cloneJob(job: Job): Promise<void> {
    if (!this.repository.cloneJob) return;
    try {
      await firstValueFrom(this.repository.cloneJob(job.id));
      this.toast.success(this.language.text('Job cloned as draft.', 'คัดลอกประกาศงานเป็นฉบับร่างแล้ว'));
      await this.loadJobs();
    } catch (error) {
      this.toast.error(error instanceof Error ? error.message : 'Unable to clone job');
    }
  }

  protected async renewJob(job: Job): Promise<void> {
    if (!this.repository.renewJob) return;
    try {
      await firstValueFrom(this.repository.renewJob(job.id, 30));
      this.toast.success(this.language.text('Job renewed for 30 days.', 'ต่ออายุประกาศงานอีก 30 วันแล้ว'));
      await this.loadJobs();
    } catch (error) {
      this.toast.error(error instanceof Error ? error.message : 'Unable to renew job');
    }
  }

  protected async loadJobs(): Promise<void> {
    this.loading.set(true); this.error.set(false);
    try { this.jobs.set(await firstValueFrom(this.repository.jobs())); }
    catch { this.error.set(true); this.jobs.set([]); }
    finally { this.loading.set(false); }
  }
}
