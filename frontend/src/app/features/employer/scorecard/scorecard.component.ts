import { LanguageService } from '../../../core/i18n/language.service';
import { SystemMessagePipe } from '../../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LocaleNumberPipe } from '../../../core/i18n/locale-number.pipe';
import { LocaleDatePipe } from '../../../core/i18n/locale-date.pipe';
import { Component, computed, inject, OnInit, signal } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ScorecardStore } from './scorecard.store';
import { Scorecard } from '../../../domain/scorecard.model';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { DialogFocusDirective } from '../../../shared/ui/modal/dialog-focus.directive';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';

@Component({
  selector: 'app-scorecard', standalone: true, providers: [ScorecardStore],
  imports: [SystemMessagePipe,TranslatePipe,LocaleNumberPipe,LocaleDatePipe,FormsModule, RouterLink, PaginationComponent, DialogFocusDirective, SkeletonComponent],
  template: `
    <main class="shell max-w-6xl py-8">
      <a routerLink="/employer/interviews" class="text-sm font-semibold text-blue-800">{{ ('← Interviews' | t) }}</a>
      <header class="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div><p class="text-xs font-bold uppercase tracking-widest text-blue-700">{{ ('Private hiring feedback' | t) }}</p><h1 class="mt-2 text-3xl font-bold">{{ ('Interview scorecard' | t) }}</h1>
          <p class="mt-3 max-w-2xl text-sm leading-6 text-slate-600">{{ language.text('Capture job-relevant evidence and a consistent recommendation. This feedback is visible only to your employer account.','บันทึกหลักฐานที่เกี่ยวกับงานและข้อเสนอแนะอย่างสม่ำเสมอ เฉพาะบัญชีนายจ้างของคุณเท่านั้นที่เห็นข้อมูลนี้') }}</p></div>
        <span class="rounded-full bg-blue-50 px-4 py-2 text-xs font-bold text-blue-900">{{ store.scorecard()?.status === 'FINALIZED' ? (('Finalized · read-only' | t)) : (('Private draft' | t)) }}</span>
      </header>
      @if (store.loading()) {
        <p role="status" class="sr-only">{{ ('Loading scorecard…' | t) }}</p>
        <section class="mt-6 rounded-xl border border-blue-100 bg-blue-50/50 p-5 space-y-2">
          <app-skeleton [height]="22" width="36%" />
          <app-skeleton [height]="16" width="48%" />
        </section>
        <div class="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <section class="card-surface p-5 sm:p-6 space-y-5">
            <app-skeleton [height]="22" width="30%" />
            <div class="grid gap-4 sm:grid-cols-3">
              @for (item of [1, 2, 3]; track item) {
                <div class="space-y-2"><app-skeleton [height]="14" width="68%" /><app-skeleton [height]="44" width="100%" rounded="lg" /></div>
              }
            </div>
            <div class="space-y-2"><app-skeleton [height]="14" width="24%" /><app-skeleton [height]="96" width="100%" rounded="lg" /></div>
            <div class="space-y-2"><app-skeleton [height]="14" width="24%" /><app-skeleton [height]="96" width="100%" rounded="lg" /></div>
            <div class="flex gap-3 pt-2"><app-skeleton [height]="44" width="128px" rounded="lg" /><app-skeleton [height]="44" width="148px" rounded="lg" /></div>
          </section>
          <aside class="card-surface p-5 sm:p-6 space-y-4">
            <app-skeleton [height]="22" width="48%" />
            @for (row of [1, 2, 3]; track row) {
              <div class="rounded-lg border border-slate-200 p-4 space-y-2">
                <app-skeleton [height]="16" width="54%" />
                <app-skeleton [height]="12" width="40%" />
              </div>
            }
          </aside>
        </div>
      }
      @else if (store.error()) { <div role="alert" class="card-surface mt-6 p-6 text-red-800">{{ (store.error() | systemMessage) }} <button class="ml-3 underline" (click)="reload($event)">{{ ('Retry' | t) }}</button></div> }
      @else if (store.interview(); as interview) {
        <section class="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-100 bg-blue-50/60 p-5">
          <div class="min-w-0"><h2 class="break-words text-lg font-bold">{{ interview.candidateName }}</h2><p class="mt-1 break-words text-sm text-slate-600">{{ interview.jobTitle }} {{ ('· Round' | t) }} {{ (interview.round | localNumber) }}</p></div>
          <div class="flex flex-wrap items-center gap-3"><span class="rounded-full bg-white px-3 py-2 text-xs font-semibold">{{ (interview.status | t) }}</span>
          <button type="button" class="min-h-11 rounded-lg border bg-white px-4 py-2 text-sm font-semibold disabled:opacity-50" [disabled]="store.saving()" (click)="reload($event)">{{ ('Reload saved version' | t) }}</button></div>
        </section>
        @if (store.notice()) { <p role="status" class="mt-5 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-900">{{ (store.notice() | t) }}</p> }
        @if (store.actionError()) { <p role="alert" class="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-800">{{ (store.actionError() | systemMessage) }} {{ ('Your form is preserved; reload to resolve a stale version.' | t) }}</p> }
        <div class="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <form class="card-surface min-w-0 p-5 sm:p-6" (ngSubmit)="store.save()">
            <h2 class="text-lg font-bold">{{ ('Evaluation' | t) }}</h2><p class="mt-2 text-sm leading-6 text-slate-500">{{ language.text('Rate observed evidence: 1 below expectations, 3 meets expectations, 5 exceeds expectations. Leave unassessed criteria blank in a draft.','ให้คะแนนตามหลักฐาน: 1 ต่ำกว่าคาด 3 ตามที่คาด 5 เกินคาด เกณฑ์ที่ยังไม่ประเมินสามารถเว้นว่างในแบบร่าง') }}</p>
            <fieldset class="mt-5 min-w-0 space-y-5" [disabled]="readOnly() || store.saving()">
              <legend class="sr-only">{{ ('Interview feedback' | t) }}</legend>
              <div class="grid gap-4 sm:grid-cols-3">
                @for (criterion of criteria; track criterion.key) {
                  <label class="grid min-w-0 gap-2 text-sm font-semibold">{{ (criterion.label | t) }}
                    <select [name]="criterion.key" class="min-h-11 min-w-0 w-full rounded-lg border border-slate-300 bg-white px-3 py-2" [ngModel]="store.form()[criterion.key]" (ngModelChange)="rate(criterion.key, $event)">
                      <option [ngValue]="null">{{ ('Not rated' | t) }}</option>@for (rating of ratings; track rating) { <option [ngValue]="rating">{{ rating }} / 5</option> }
                    </select>
                  </label>
                }
              </div>
              <label class="grid gap-2 text-sm font-semibold">{{ ('Strengths' | t) }}<textarea name="strengths" rows="4" maxlength="2000" class="w-full min-w-0 rounded-lg border border-slate-300 p-3 font-normal" [placeholder]="('Specific examples of relevant skills and effective decisions' | t)" [ngModel]="store.form().strengths" (ngModelChange)="store.edit({ strengths: $event })"></textarea><span class="text-right text-xs font-normal text-slate-500">{{ store.form().strengths.length }} / 2000</span></label>
              <label class="grid gap-2 text-sm font-semibold">{{ ('Concerns' | t) }}<textarea name="concerns" rows="4" maxlength="2000" class="w-full min-w-0 rounded-lg border border-slate-300 p-3 font-normal" [placeholder]="('Job-related gaps and areas to explore further' | t)" [ngModel]="store.form().concerns" (ngModelChange)="store.edit({ concerns: $event })"></textarea><span class="text-right text-xs font-normal text-slate-500">{{ store.form().concerns.length }} / 2000</span></label>
              <label class="grid gap-2 text-sm font-semibold">{{ ('Overall recommendation' | t) }}<select name="recommendation" class="min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2" [ngModel]="store.form().recommendation" (ngModelChange)="store.edit({ recommendation: $event })"><option [ngValue]="null">{{ ('Not decided' | t) }}</option><option value="STRONG_HIRE">{{ ('Strong hire' | t) }}</option><option value="HIRE">{{ ('Hire' | t) }}</option><option value="HOLD">{{ ('Hold for more evidence' | t) }}</option><option value="NO_HIRE">{{ ('No hire' | t) }}</option></select></label>
            </fieldset>
            @if (readOnly()) { <p class="mt-5 rounded-lg bg-slate-100 p-4 text-sm text-slate-600">{{ store.scorecard()?.status === 'FINALIZED' ? (('This finalized scorecard cannot be changed.' | t)) : (('This interview closed without completion. Existing feedback is read-only.' | t)) }}</p> }
            @else {
              <div class="mt-6 flex flex-wrap items-center gap-3 border-t pt-5"><button type="submit" class="min-h-11 rounded-lg bg-blue-800 px-5 py-3 text-sm font-bold text-white disabled:opacity-50" [disabled]="store.saving()">{{ store.saving() ? (('Saving…' | t)) : (('Save draft' | t)) }}</button>
                <button type="button" class="min-h-11 rounded-lg border border-blue-800 px-5 py-3 text-sm font-bold text-blue-800 disabled:opacity-50" [disabled]="store.saving() || interview.status !== 'COMPLETED'" (click)="requestFinalize($event)">{{ ('Review & finalize' | t) }}</button>
                <span class="text-xs text-slate-500">{{ store.dirty() ? (('Unsaved changes' | t)) : store.scorecard() ? (('Saved version' | t) + ' ') + (store.scorecard()!.version | localNumber) : (('Not saved yet' | t)) }}</span>
              </div>
              @if (interview.status !== 'COMPLETED') { <p class="mt-3 text-xs leading-5 text-slate-500">{{ language.text('Mark the interview completed from Interviews before finalizing. Saving feedback never changes the candidate\\'s application status.','บันทึกการสัมภาษณ์ว่าเสร็จสิ้นในหน้าการสัมภาษณ์ก่อนยืนยันแบบประเมิน การบันทึกผลประเมินไม่เปลี่ยนสถานะใบสมัคร') }}</p> }
            }
          </form>
          <aside class="card-surface min-w-0 p-5 sm:p-6" [attr.aria-label]="('Scorecard revision history' | t)">
            <h2 class="text-lg font-bold">{{ ('Revision history' | t) }}</h2><p class="mt-2 text-sm leading-6 text-slate-500">{{ ('Each saved version remains available. Unsaved edits are not recorded.' | t) }}</p>
            @if (store.historyLoading()) {
              <p role="status" class="sr-only">{{ ('Loading revisions…' | t) }}</p>
              <div class="mt-5 space-y-3">
                @for (row of [1, 2, 3]; track row) {
                  <div class="rounded-lg border border-slate-200 p-4 space-y-2">
                    <app-skeleton [height]="16" width="52%" />
                    <app-skeleton [height]="12" width="40%" />
                  </div>
                }
              </div>
            }
            @else if (store.historyError()) { <p role="alert" class="mt-5 text-sm text-red-700">{{ (store.historyError() | systemMessage) }} <button class="underline" (click)="store.history(store.historyPage())">{{ ('Retry history' | t) }}</button></p> }
            @else {
              <ol class="mt-5 space-y-3">@for (item of store.revisions(); track item.version) {
                <li><button type="button" class="w-full rounded-lg border border-slate-200 p-4 text-left hover:border-blue-400" [attr.aria-label]="(('View scorecard revision' | t) + ' ') + (item.version | localNumber)" (click)="openRevision(item, $event)"><span class="flex flex-wrap justify-between gap-2 text-sm font-bold"><span>{{ ('Version' | t) }} {{ (item.version | localNumber) }}</span><span class="text-xs text-blue-800">{{ (item.status | t) }}</span></span><span class="mt-2 block text-xs text-slate-500">{{ item.updatedAt | localDate:'medium' }}</span></button></li>
              } @empty { <li class="rounded-lg bg-slate-50 p-5 text-sm text-slate-500">{{ ('No saved feedback yet. Save a draft to start the record.' | t) }}</li> }</ol>
              <app-pagination [page]="store.historyPage()" [totalPages]="store.historyPages()" (pageChange)="store.history($event)" />
            }
            <p class="mt-6 border-t pt-4 text-xs leading-5 text-slate-500">{{ ('Private to the job owner. Recommendations do not automatically hire, reject or notify candidates.' | t) }}</p>
          </aside>
        </div>
      }
      @if (confirmation(); as action) {
        <div class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/50 p-4"><section appDialogFocus [attr.aria-label]="('Confirm scorecard action' | t)" (dismissed)="closeConfirmation()" class="max-h-full w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
          <h2 class="text-xl font-bold">{{ action === 'finalize' ? (('Finalize this scorecard?' | t)) : (('Discard unsaved changes?' | t)) }}</h2><p class="mt-3 text-sm leading-6 text-slate-600">{{ action === 'finalize' ? (language.text('Your current feedback will be saved as a read-only final version. This does not change the application status or notify the candidate.','ความเห็นปัจจุบันจะบันทึกเป็นเวอร์ชันยืนยันที่อ่านได้อย่างเดียว โดยไม่เปลี่ยนสถานะใบสมัครหรือแจ้งผู้สมัคร')) : (('Reloading replaces this form with the latest saved version. Unsaved changes will be lost.' | t)) }}</p>
          <div class="mt-6 flex flex-wrap gap-3"><button type="button" class="min-h-11 rounded-lg border px-4 py-2" [disabled]="store.saving()" (click)="closeConfirmation()">{{ ('Keep editing' | t) }}</button><button type="button" class="min-h-11 rounded-lg bg-blue-800 px-4 py-2 font-bold text-white disabled:opacity-50" [disabled]="store.saving()" (click)="confirm()">{{ action === 'finalize' ? (('Finalize scorecard' | t)) : (('Discard & reload' | t)) }}</button></div>
        </section></div>
      }
      @if (revision(); as item) {
        <div class="fixed inset-0 z-50 bg-slate-950/50"></div><aside appDialogFocus [attr.aria-label]="('Saved scorecard revision' | t)" (dismissed)="revision.set(null)" class="fixed right-0 top-0 z-50 h-dvh w-full max-w-lg overflow-y-auto bg-white p-5 shadow-xl sm:p-6">
          <div class="flex items-start justify-between gap-3"><h2 class="text-xl font-bold">{{ ('Version' | t) }} {{ (item.version | localNumber) }} · {{ (item.status | t) }}</h2><button type="button" [attr.aria-label]="('Close revision' | t)" class="min-h-11 min-w-11 rounded border" (click)="revision.set(null)">×</button></div>
          <p class="mt-3 text-sm text-slate-500">{{ item.updatedAt | localDate:'medium' }}</p><dl class="mt-6 space-y-4">@for (criterion of criteria; track criterion.key) { <div class="flex flex-wrap justify-between gap-3 rounded-lg bg-slate-50 p-3 text-sm"><dt>{{ (criterion.label | t) }}</dt><dd class="font-bold">{{ item.feedback[criterion.key] ?? (('Not rated' | t)) }}</dd></div> }
            <div><dt class="font-bold">{{ ('Strengths' | t) }}</dt><dd class="mt-2 whitespace-pre-line break-words text-sm leading-6">{{ item.feedback.strengths || (('No notes' | t)) }}</dd></div><div><dt class="font-bold">{{ ('Concerns' | t) }}</dt><dd class="mt-2 whitespace-pre-line break-words text-sm leading-6">{{ item.feedback.concerns || (('No notes' | t)) }}</dd></div><div><dt class="font-bold">{{ ('Recommendation' | t) }}</dt><dd class="mt-2 text-sm">{{ (item.feedback.recommendation | t) || (('Not decided' | t)) }}</dd></div>
          </dl>
        </aside>
      }
    </main>
  `,
})
export class ScorecardComponent implements OnInit {
  protected readonly language=inject(LanguageService);
  protected readonly store = inject(ScorecardStore);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;
  protected readonly ratings = [1, 2, 3, 4, 5];
  protected readonly criteria = [{ key: 'technicalSkills', label: 'Technical skills' }, { key: 'communication', label: 'Communication' }, { key: 'problemSolving', label: 'Problem-solving' }] as const;
  protected readonly readOnly = computed(() => this.store.scorecard()?.status === 'FINALIZED' || !['PROPOSED', 'CONFIRMED', 'COMPLETED'].includes(this.store.interview()?.status ?? ''));
  protected readonly confirmation = signal<'reload' | 'finalize' | null>(null);
  protected readonly revision = signal<Scorecard | null>(null);
  ngOnInit() { void this.store.load(this.id); }
  protected rate(key: 'technicalSkills' | 'communication' | 'problemSolving', value: number | null) { this.store.edit({ [key]: value }); }
  protected openRevision(item: Scorecard, event: Event) { (event.currentTarget as HTMLElement).focus(); this.revision.set(item); }
  protected reload(event?: Event) { if (this.store.dirty()) { (event?.currentTarget as HTMLElement | undefined)?.focus(); this.confirmation.set('reload'); } else void this.store.load(this.id); }
  protected requestFinalize(event?: Event) { if (this.store.prepareFinalization()) { (event?.currentTarget as HTMLElement | undefined)?.focus(); this.confirmation.set('finalize'); } }
  protected closeConfirmation() { if (!this.store.saving()) this.confirmation.set(null); }
  protected async confirm() {
    if (this.confirmation() === 'reload') { this.confirmation.set(null); await this.store.load(this.id); }
    else { this.confirmation.set(null); await this.store.save(true); }
  }
}
