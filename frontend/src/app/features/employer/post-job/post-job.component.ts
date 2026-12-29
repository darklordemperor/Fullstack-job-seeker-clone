import { SystemMessagePipe } from '../../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { JobEditorStore } from './job-editor.store';
import { EmploymentType,WorkMode } from '../../../domain/job.model';
import { JobArrangementFieldsComponent, jobAttributeLabel } from '../../../shared/ui/job-arrangement-fields.component';
import { SalaryRangePipe } from '../../../shared/pipes/salary-range.pipe';
import { ScreeningQuestionsEditorComponent } from './screening-questions-editor.component';
import { JobTemplatesBarComponent } from './job-templates-bar.component';
import { JobTemplate } from '../../../domain/repositories/job-template.repository.port';
import { LanguageService } from '../../../core/i18n/language.service';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';

@Component({
  selector: 'app-post-job',
  standalone: true,
  providers: [JobEditorStore],
  imports: [SystemMessagePipe,TranslatePipe,FormsModule, RouterLink,JobArrangementFieldsComponent,SalaryRangePipe,SkeletonComponent,ScreeningQuestionsEditorComponent,JobTemplatesBarComponent],
  template: `
    <main class="shell max-w-3xl py-8">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="mt-4 text-2xl font-bold">{{ store.job() ? (('Edit job' | t)) : (('Post a job' | t)) }}</h1>
          <p class="mt-2 text-sm text-slate-600">{{ ('Create a draft with enough detail for job seekers to understand the role.' | t) }}</p>
        </div>
        <button type="button" class="mt-4 rounded-md border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-900" (click)="previewing.set(!previewing())">
          {{ previewing() ? language.text('Back to editor', 'กลับไปแก้ไข') : language.text('Preview as candidate', 'ดูตัวอย่างมุมมองผู้สมัคร') }}
        </button>
      </div>
      @if (previewing()) {
        <article class="card-surface mt-6 overflow-hidden">
          <header class="bg-blue-50 p-7">
            <p class="text-xs font-bold uppercase tracking-wide text-blue-800">{{ language.text('Candidate preview', 'ตัวอย่างประกาศงาน') }}</p>
            <h2 class="mt-2 text-2xl font-bold text-slate-900">{{ title() || language.text('Untitled job posting', 'ยังไม่ได้ระบุชื่อตำแหน่ง') }}</h2>
            <p class="mt-2 text-sm text-slate-600">{{ location() || language.text('Location not set', 'ยังไม่ระบุสถานที่') }}</p>
            <p class="mt-1 text-sm text-slate-600">{{ label(employmentType()) }} · {{ label(workMode()) }}</p>
            <p class="mt-2 text-sm font-semibold text-slate-900">{{ { min: salaryMin(), max: salaryMax(), currency: currency() || 'THB' } | salaryRange }}</p>
          </header>
          <section class="p-7">
            <h3 class="text-base font-bold text-slate-900">{{ ('About this opportunity' | t) }}</h3>
            <p class="mt-3 whitespace-pre-line text-sm leading-7 text-slate-700">{{ description() || language.text('No job description written yet.', 'ยังไม่มีรายละเอียดงาน') }}</p>
          </section>
        </article>
      }
      @if (store.error()) { <p role="alert" class="mt-5 text-red-800">{{ (store.error() | systemMessage) }} <button class="underline" (click)="load()">{{ ('Retry' | t) }}</button></p> }
      @if (store.actionError()) { <p role="alert" class="mt-5 text-red-800">{{ (store.actionError() | systemMessage) }}</p> }
      @if (store.notice()) { <p role="status" class="mt-5 text-emerald-800">{{ (store.notice() | t) }}</p> }
      @if (store.loading()) {
        <p role="status" class="sr-only">{{ ('Loading job…' | t) }}</p>
        <section class="card-surface mt-6 grid gap-5 p-6">
          @for (field of [1, 2, 3]; track field) {
            <div class="space-y-2">
              <app-skeleton [height]="16" width="28%" />
              <app-skeleton [height]="44" width="100%" />
            </div>
          }
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="space-y-2"><app-skeleton [height]="16" width="42%" /><app-skeleton [height]="44" width="100%" /></div>
            <div class="space-y-2"><app-skeleton [height]="16" width="42%" /><app-skeleton [height]="44" width="100%" /></div>
          </div>
          <div class="space-y-2">
            <app-skeleton [height]="16" width="24%" />
            <app-skeleton [height]="144" width="100%" />
          </div>
          <div class="flex flex-wrap gap-3">
            <app-skeleton [height]="44" width="132px" />
            <app-skeleton [height]="44" width="132px" />
          </div>
        </section>
      } @else {
      <app-job-templates-bar
        [currentDraft]="{ title: title(), description: description(), location: location(), salaryMin: salaryMin(), salaryMax: salaryMax(), salaryCurrency: currency(), employmentType: employmentType(), workMode: workMode() }"
        (templateApplied)="applyTemplate($event)" />
      <form class="card-surface mt-6 p-6" (ngSubmit)="save('DRAFT')">
        <fieldset class="grid min-w-0 gap-4" [disabled]="store.loading() || store.saving() || !!store.error()">
        <label for="job-title" class="grid gap-2 text-sm font-semibold">

          {{ ('Job title' | t) }}
          <input id="job-title" class="w-full h-11 rounded-md border border-slate-300 px-3" [placeholder]="('Job title' | t)" [ngModel]="title()" (ngModelChange)="title.set($event)" name="title">
        </label>
        <label for="job-location" class="grid gap-2 text-sm font-semibold">

          {{ ('Location' | t) }}
          <input id="job-location" class="w-full h-11 rounded-md border border-slate-300 px-3" [placeholder]="('Location' | t)" [ngModel]="location()" (ngModelChange)="location.set($event)" name="location">
        </label>
        <app-job-arrangement-fields [filter]="false" [employmentType]="employmentType()" (employmentTypeChange)="employmentType.set($event)" [workMode]="workMode()" (workModeChange)="workMode.set($event)" />
        <label class="grid gap-2 text-sm font-semibold">{{ language.text('Salary currency','สกุลเงินของเงินเดือน') }}<input class="h-11 min-w-0 rounded-md border border-slate-300 px-3 uppercase" name="salaryCurrency" maxlength="3" [ngModel]="currency()" (ngModelChange)="currency.set($event)"></label>
        <div class="grid gap-4 sm:grid-cols-2">
          <label for="job-salaryMin" class="grid gap-2 text-sm font-semibold">

            {{ ('Minimum salary' | t) }}
            <input id="job-salaryMin" class="w-full h-11 rounded-md border border-slate-300 px-3" type="number" [placeholder]="('Minimum salary' | t)" [ngModel]="salaryMin()" (ngModelChange)="salaryMin.set($event)" name="salaryMin">
          </label>
          <label for="job-salaryMax" class="grid gap-2 text-sm font-semibold">

            {{ ('Maximum salary' | t) }}
            <input id="job-salaryMax" class="w-full h-11 rounded-md border border-slate-300 px-3" type="number" [placeholder]="('Maximum salary' | t)" [ngModel]="salaryMax()" (ngModelChange)="salaryMax.set($event)" name="salaryMax">
          </label>
        </div>
        <label for="job-description" class="grid gap-2 text-sm font-semibold">

          {{ ('Description' | t) }}
          <textarea id="job-description" class="w-full min-h-36 rounded-md border border-slate-300 p-3" [placeholder]="('Description' | t)" [ngModel]="description()" (ngModelChange)="description.set($event)" name="description"></textarea>
        </label>
        <div class="flex flex-wrap gap-3">
          <button type="submit" class="rounded-md border border-slate-300 px-6 py-3 text-sm font-bold">{{ store.saving() ? (('Saving…' | t)) : store.job() ? (('Save changes' | t)) : (('Save draft' | t)) }}</button>
          @if (store.job()?.status !== 'ACTIVE') { <button type="button" class="rounded-md bg-pink-600 px-6 py-3 text-sm font-bold text-white" (click)="save('ACTIVE')">{{ ('Publish job' | t) }}</button> }
        </div>
        </fieldset>
      </form>
      @if (store.job(); as savedJob) {
        <app-screening-questions-editor [jobId]="savedJob.id" />
      }
      }
      <a routerLink="/employer/manage-jobs" class="mt-5 inline-block text-sm font-semibold text-blue-800">{{ ('← Manage jobs' | t) }}</a>
    </main>
  `,
})
export class PostJobComponent implements OnInit {
  protected readonly store = inject(JobEditorStore);
  protected readonly language=inject(LanguageService);
  protected readonly employmentType=signal<EmploymentType|null>(null);
  protected readonly workMode=signal<WorkMode|null>(null);
  private readonly route = inject(ActivatedRoute);
  private readonly browserLocation = inject(Location);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly title = signal('');
  protected readonly location = signal('');
  protected readonly currency = signal('THB');
  protected readonly salaryMin = signal<number | null>(null);
  protected readonly salaryMax = signal<number | null>(null);
  protected readonly description = signal('');
  protected readonly previewing = signal(false);
  protected label(value: string | null | undefined): string { return jobAttributeLabel(value, this.language); }

  ngOnInit(): void { void this.load(); }

  protected async load(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;
    const job = await this.store.load(id);
    if (!job) return;
    this.title.set(job.title); this.description.set(job.description); this.location.set(job.location ?? '');
    this.salaryMin.set(job.salaryMin ?? null); this.salaryMax.set(job.salaryMax ?? null); this.currency.set(job.salaryCurrency ?? 'THB');
    this.employmentType.set(job.employmentType??null);this.workMode.set(job.workMode??null);
  }

  protected applyTemplate(tpl: JobTemplate): void {
    this.title.set(tpl.title);
    this.description.set(tpl.description);
    this.location.set(tpl.location ?? '');
    this.salaryMin.set(tpl.salaryMin ?? null);
    this.salaryMax.set(tpl.salaryMax ?? null);
    this.currency.set(tpl.salaryCurrency ?? 'THB');
    this.employmentType.set(tpl.employmentType ?? null);
    this.workMode.set(tpl.workMode ?? null);
  }

  protected async save(status: 'ACTIVE' | 'DRAFT'): Promise<void> {
      await this.store.save({
        title: this.title(),
        location: this.location(),
        salaryMin: this.salaryMin(),
        salaryMax: this.salaryMax(),
        salaryCurrency: this.currency().trim().toUpperCase(),employmentType:this.employmentType(),workMode:this.workMode(),
        description: this.description(),
      }, status === 'ACTIVE');
      if (this.destroyRef.destroyed) return;
      const id = this.store.job()?.id;
      if (id && !this.route.snapshot.paramMap.get('id')) this.browserLocation.replaceState('/employer/jobs/' + id + '/edit');
  }
}
