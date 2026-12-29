import { SystemMessagePipe } from '../../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LocaleDatePipe } from '../../../core/i18n/locale-date.pipe';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ResumeDownloadComponent } from '../../../shared/ui/resume-download.component';

import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { JOB_SEEKER_REPOSITORY } from '../../../core/di/repository.tokens';
import { JobApplication } from '../../../domain/application.model';
import { ApplicationDetail } from '../../../domain/hiring.model';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';
import { WithdrawApplicationStore } from './withdraw-application.store';
import { CandidateOffersPanelComponent } from './candidate-offers-panel.component';
import { CandidateScreeningPanelComponent } from './candidate-screening-panel.component';
import { CandidateNotePanelComponent } from './candidate-note-panel.component';
import { canWithdrawApplication } from '../../../domain/application-transitions';
import { LanguageService } from '../../../core/i18n/language.service';

@Component({
  selector: 'app-my-applications', standalone: true, imports: [SystemMessagePipe,TranslatePipe,LocaleDatePipe,PaginationComponent, RouterLink, ResumeDownloadComponent, SkeletonComponent, CandidateOffersPanelComponent, CandidateScreeningPanelComponent, CandidateNotePanelComponent],
  providers: [WithdrawApplicationStore],
  template: `
    <main class="shell max-w-4xl py-8">
      <p class="text-sm font-semibold text-blue-700">{{ ('Your career workspace' | t) }}</p>
      <h1 class="mt-1 text-3xl font-bold">{{ ('My applications' | t) }}</h1>
      <p class="mt-2 text-sm text-slate-600">{{ ('Track your submitted applications and hiring progress.' | t) }}</p>
      <a routerLink="/job-seeker/interviews" class="mt-4 inline-block rounded-lg border px-4 py-3 text-sm font-bold">{{ ('View interview invitations →' | t) }}</a>
      @if (withdrawal.notice()) { <p role="status" class="mt-5 rounded bg-emerald-50 p-4 text-emerald-900">{{ (withdrawal.notice() | t) }}</p> }
      @if (withdrawal.selected(); as selected) {
        <section role="group" [attr.aria-label]="language.text('Confirm withdrawal','ยืนยันการถอนใบสมัคร')" class="card-surface mt-5 border-amber-300 p-5">
          <h2 class="font-bold">{{ language.text('Withdraw application?','ถอนใบสมัครหรือไม่?') }} {{ selected.jobTitle }}</h2>
          <p class="mt-2 text-sm">{{ language.text('This cannot be undone. Active interviews will be cancelled and the employer notified. Your history and submitted résumé remain on record. You cannot reapply to this job.', 'การถอนนี้ย้อนกลับไม่ได้ นัดสัมภาษณ์ที่ยังไม่จบจะถูกยกเลิกและแจ้งนายจ้าง ประวัติและเรซูเม่ที่ส่งไว้ยังคงอยู่ และจะสมัครงานนี้ซ้ำไม่ได้') }}</p>
          @if (withdrawal.error()) { <p role="alert" class="mt-3 text-red-800">{{ (withdrawal.error() | systemMessage) }}</p> }
          <div class="mt-4 flex flex-wrap gap-3">
            <button class="min-h-11 rounded bg-red-800 px-4 py-2 font-bold text-white" [disabled]="withdrawal.busy()" (click)="confirmWithdrawal()">{{ language.text('Confirm withdrawal','ยืนยันถอนใบสมัคร') }}</button>
            <button class="min-h-11 rounded border px-4 py-2" [disabled]="withdrawal.busy()" (click)="withdrawal.cancel()">{{ language.text('Keep application','เก็บใบสมัครไว้') }}</button>
          </div>
        </section>
      }
      @if (linkedDetail(); as selected) {
        <section class="card-surface mt-5 border-blue-200 bg-blue-50/40 p-5" [attr.aria-label]="('Application from notification' | t)">
          <p class="text-xs font-semibold uppercase tracking-wide text-blue-800">{{ ('Application update' | t) }}</p><h2 class="mt-2 text-xl font-bold">{{ selected.application.jobTitle }}</h2>
          <p class="mt-2 text-sm">{{ selected.application.companyName }} · {{ (selected.application.status | t) }}</p>
          <a routerLink="/job-seeker/messages" [queryParams]="{applicationId:selected.application.id}" class="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-blue-800 underline">{{ language.text('Messages','ข้อความ') }}</a>
          @if (selected.resume; as resume) { <div class="mt-3"><app-resume-download [resume]="resume" [applicationId]="selected.application.id" /></div> }
          <ol class="mt-4 space-y-2 border-l-2 border-blue-200 pl-4">@for (event of selected.timeline; track event.id) { <li class="text-sm"><strong>{{ (event.toStatus | t) }}</strong>  · {{ event.createdAt | localDate:'medium' }}</li> } @empty { <li class="text-sm">{{ ('No historical events recorded for this older application.' | t) }}</li> }</ol>
        </section>
      }
      @if (error()) { <p role="alert" class="mt-5 rounded bg-red-50 p-4 text-red-800">{{ (error() | systemMessage) }} <button class="underline" (click)="load(page())">{{ ('Retry' | t) }}</button></p> }
      @if (loading()) {
        <p role="status" class="sr-only">{{ ('Loading applications…' | t) }}</p>
        <div aria-hidden="true" class="mt-6 grid gap-4">
          @for (row of [1, 2, 3]; track row) {
            <div class="card-surface p-5 space-y-4">
              <div class="flex flex-wrap justify-between gap-4">
                <div class="flex-1 space-y-2">
                  <app-skeleton [height]="20" width="56%" />
                  <app-skeleton [height]="16" width="38%" />
                  <app-skeleton [height]="14" width="28%" />
                </div>
                <app-skeleton [height]="28" width="96px" rounded="full" />
              </div>
              <div class="flex flex-wrap gap-4">
                <app-skeleton [height]="18" width="128px" />
                <app-skeleton [height]="18" width="84px" />
              </div>
            </div>
          }
        </div>
      }
      @else {
        <div class="mt-6 grid gap-4">
          @for (application of applications(); track application.id) {
            <article class="card-surface p-5">
              <div class="flex flex-wrap justify-between gap-4">
                <div><h2 class="font-bold">{{ application.jobTitle }}</h2><p class="mt-1 text-sm text-slate-600">{{ application.companyName }}</p>
                <p class="mt-2 text-xs text-slate-500">{{ ('Applied' | t) }} {{ application.appliedAt | localDate:'mediumDate' }}</p></div>
                <span class="h-fit rounded-full bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800">{{ (application.status | t) }}</span>
              </div>
              <ol class="mt-4 grid grid-cols-3 gap-2" [attr.aria-label]="language.text('Application progress', 'ความคืบหน้าใบสมัคร')">
                @for (step of progressSteps(application.status); track step.key; let idx = $index) {
                  <li class="flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold"
                    [class.border-blue-600]="step.state === 'current'"
                    [class.bg-blue-50]="step.state === 'current'"
                    [class.text-blue-900]="step.state === 'current'"
                    [class.border-emerald-300]="step.state === 'done'"
                    [class.bg-emerald-50]="step.state === 'done'"
                    [class.text-emerald-800]="step.state === 'done'"
                    [class.border-red-300]="step.state === 'terminal-negative'"
                    [class.bg-red-50]="step.state === 'terminal-negative'"
                    [class.text-red-800]="step.state === 'terminal-negative'"
                    [class.border-slate-200]="step.state === 'upcoming'"
                    [class.text-slate-400]="step.state === 'upcoming'">
                    <span class="grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold"
                      [class.bg-blue-700]="step.state === 'current'"
                      [class.text-white]="step.state === 'current' || step.state === 'done' || step.state === 'terminal-negative'"
                      [class.bg-emerald-600]="step.state === 'done'"
                      [class.bg-red-700]="step.state === 'terminal-negative'"
                      [class.bg-slate-200]="step.state === 'upcoming'">{{ idx + 1 }}</span>
                    <span class="truncate">{{ step.label | t }}</span>
                  </li>
                }
              </ol>
              <button class="mt-4 text-sm font-semibold text-blue-800 underline" (click)="showHistory(application.id)">{{ ('View status history' | t) }}</button>
              <a routerLink="/job-seeker/messages" [queryParams]="{applicationId:application.id}" class="ml-4 mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-blue-800 underline">{{ language.text('Messages','ข้อความ') }}</a>
              @if (canWithdraw(application.status)) { <button class="ml-4 mt-4 min-h-11 text-sm font-semibold text-red-800 underline" [disabled]="withdrawal.busy()" (click)="withdrawal.select(application)">{{ language.text('Withdraw application','ถอนใบสมัคร') }}</button> }
              @if (detail()?.application?.id === application.id) {
                @if (detail()?.resume; as resume) { <div class="mt-3"><app-resume-download [resume]="resume" [applicationId]="application.id" /></div> }
                <ol class="mt-4 space-y-3 border-l-2 border-blue-100 pl-4">
                  @for (event of detail()!.timeline; track event.id) {
                    <li class="text-sm"><strong>{{ (event.toStatus | t) }}</strong> <span class="text-slate-500">{{ event.createdAt | localDate:'medium' }}</span></li>
                  } @empty { <li class="text-sm text-slate-500">{{ ('No historical events recorded for this older application.' | t) }}</li> }
                </ol>
                <app-candidate-offers-panel [applicationId]="application.id" />
                <app-candidate-screening-panel [applicationId]="application.id" [jobId]="application.jobId" />
                <app-candidate-note-panel [applicationId]="application.id" />
              }
            </article>
          } @empty { @if (!error()) { <section class="card-surface p-10 text-center"><h2 class="text-lg font-bold">{{ ('Your next opportunity starts here' | t) }}</h2><p class="mt-2 text-slate-500">{{ ('You have not submitted an application yet.' | t) }}</p><a routerLink="/jobs" class="mt-5 inline-block rounded bg-blue-800 px-5 py-3 font-semibold text-white">{{ ('Find a job' | t) }}</a></section> } }
        </div>
      }
      <app-pagination [page]="page()" [totalPages]="totalPages()" (pageChange)="load($event)" />
    </main>`,
})
export class MyApplicationsComponent implements OnInit {
  private readonly repo = inject(JOB_SEEKER_REPOSITORY);
  private readonly route = inject(ActivatedRoute);
  protected readonly withdrawal = inject(WithdrawApplicationStore);
  protected readonly language = inject(LanguageService);
  protected readonly canWithdraw = canWithdrawApplication;
  protected readonly linkedDetail=signal<ApplicationDetail | null>(null);
  protected readonly applications = signal<JobApplication[]>([]);
  protected readonly detail = signal<ApplicationDetail | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly page = signal(0);
  protected readonly totalPages = signal(1);
  private version = 0;
  protected async confirmWithdrawal(): Promise<void> {
    const updated = await this.withdrawal.confirm();
    if (!updated) return;
    await this.load(this.page());
    if (this.detail()?.application.id === updated.id) await this.showHistory(updated.id);
    if (this.linkedDetail()?.application.id === updated.id) await this.openLinked(updated.id);
  }
  ngOnInit(): void {
    void this.load(0);
    const id=this.route.snapshot.queryParamMap.get('applicationId');
    if (id) void this.openLinked(id);
  }
  private async openLinked(id: string): Promise<void> {
    try { this.linkedDetail.set(await firstValueFrom(this.repo.application(id))); }
    catch { this.error.set('This application is unavailable or belongs to another account.'); }
  }
  protected async load(page: number): Promise<void> {
    const version = ++this.version;
    this.loading.set(true); this.error.set('');
    try {
      const result = await firstValueFrom(this.repo.applicationsPage(page));
      if (version === this.version) { this.applications.set(result.content); this.page.set(result.page); this.totalPages.set(result.totalPages); }
    } catch { if (version === this.version) this.error.set('Unable to load your applications.'); }
    finally { if (version === this.version) this.loading.set(false); }
  }
  protected async showHistory(id: string): Promise<void> {
    try { this.detail.set(await firstValueFrom(this.repo.application(id))); }
    catch { this.error.set('Unable to load this application history.'); }
  }

  protected progressSteps(status: string): { key: string; label: string; state: 'done' | 'current' | 'upcoming' | 'terminal-negative' }[] {
    if (status === 'HIRED') {
      return [
        { key: 'submitted', label: 'SUBMITTED', state: 'done' },
        { key: 'reviewing', label: 'REVIEWING', state: 'done' },
        { key: 'hired', label: 'HIRED', state: 'done' },
      ];
    }
    if (status === 'REJECTED' || status === 'WITHDRAWN') {
      return [
        { key: 'submitted', label: 'SUBMITTED', state: 'done' },
        { key: 'reviewing', label: 'REVIEWING', state: 'done' },
        { key: 'outcome', label: status, state: 'terminal-negative' },
      ];
    }
    if (status === 'REVIEWING') {
      return [
        { key: 'submitted', label: 'SUBMITTED', state: 'done' },
        { key: 'reviewing', label: 'REVIEWING', state: 'current' },
        { key: 'outcome', label: 'HIRED', state: 'upcoming' },
      ];
    }
    return [
      { key: 'submitted', label: 'SUBMITTED', state: 'current' },
      { key: 'reviewing', label: 'REVIEWING', state: 'upcoming' },
      { key: 'outcome', label: 'HIRED', state: 'upcoming' },
    ];
  }
}
