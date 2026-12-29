import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { Component, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap, Subject } from 'rxjs';
import { JOB_REPOSITORY } from '../../../core/di/repository.tokens';
import { Job } from '../../../domain/job.model';
import { SalaryRangePipe } from '../../../shared/pipes/salary-range.pipe';
import { JobActionsComponent } from '../job-actions.component';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { jobAttributeLabel } from '../../../shared/ui/job-arrangement-fields.component';

interface DetailState { job: Job | null; loading: boolean; error: string }
@Component({
  selector: 'app-job-detail', standalone: true, imports: [TranslatePipe,SalaryRangePipe, JobActionsComponent, RouterLink, SkeletonComponent],
  template: `
    <main class="shell max-w-3xl py-8">
      <a routerLink="/jobs" class="text-sm font-semibold text-blue-800">{{ ('← Browse jobs' | t) }}</a>
      @if (state().loading) {
        <p role="status" class="sr-only">{{ ('Loading job…' | t) }}</p>
        <div aria-hidden="true" class="card-surface mt-6 overflow-hidden">
          <div class="bg-blue-50/70 p-7 space-y-3">
            <app-skeleton [height]="16" width="32%" />
            <app-skeleton [height]="32" width="72%" />
            <app-skeleton [height]="16" width="40%" />
            <app-skeleton [height]="16" width="48%" />
            <app-skeleton [height]="16" width="35%" />
          </div>
          <div class="p-7 space-y-4">
            <div class="flex flex-wrap gap-3">
              <app-skeleton [height]="44" width="136px" rounded="lg" />
              <app-skeleton [height]="44" width="116px" rounded="lg" />
            </div>
            <div class="pt-4 space-y-3">
              <app-skeleton [height]="22" width="190px" />
              <app-skeleton [height]="14" width="100%" />
              <app-skeleton [height]="14" width="96%" />
              <app-skeleton [height]="14" width="92%" />
              <app-skeleton [height]="14" width="80%" />
            </div>
          </div>
        </div>
      }
      @else if (state().error) {
        <section class="card-surface mt-6 p-8" role="alert"><h1 class="text-xl font-bold">{{ (state().error | t) }}</h1>
          <button class="mt-5 rounded border px-5 py-2" (click)="retry.next()">{{ ('Try again' | t) }}</button></section>
      } @else if (state().job; as job) {
        <article class="card-surface mt-6 overflow-hidden">
          <header class="bg-blue-50 p-7"><p class="font-semibold text-blue-800"><a [routerLink]="['/companies',job.employerId]" class="underline">{{ job.companyName }}</a></p>
            <h1 class="mt-3 text-3xl font-bold">{{ job.title }}</h1><p class="mt-3 text-sm text-slate-600">{{ job.location }}</p>
            <p class="mt-2 text-sm text-slate-600">{{ label(job.employmentType) }} · {{ label(job.workMode) }}</p>
            <p class="mt-2 text-sm font-semibold">{{ { min: job.salaryMin, max: job.salaryMax, currency: job.salaryCurrency ?? 'THB' } | salaryRange }}</p></header>
          <section class="p-7"><app-job-actions [jobId]="job.id" /><h2 class="mt-8 text-lg font-bold">{{ ('About this opportunity' | t) }}</h2>
            <p class="mt-4 whitespace-pre-line text-sm leading-7 text-slate-700">{{ job.description }}</p></section>
        </article>
      }
    </main>`,
})
export class JobDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly jobs = inject(JOB_REPOSITORY);
  private readonly language=inject(LanguageService);
  protected label(value:string|null|undefined):string{return jobAttributeLabel(value,this.language);}
  protected readonly retry = new Subject<void>();
  protected readonly state = toSignal(this.route.paramMap.pipe(
    switchMap(params => this.retry.pipe(startWith(undefined), switchMap(() => this.jobs.findById(params.get('id') ?? '').pipe(
      map(job => ({ job, loading: false, error: '' })),
      catchError((error: HttpErrorResponse) => of({ job: null, loading: false, error: error.status === 404 ? 'This job is no longer available' : 'Unable to load this job' })),
      startWith({ job: null, loading: true, error: '' } as DetailState),
    )))),
  ), { initialValue: { job: null, loading: true, error: '' } as DetailState });
}
