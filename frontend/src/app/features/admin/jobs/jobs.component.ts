import { SystemMessagePipe } from '../../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { Component, inject, OnInit } from '@angular/core';
import { AdminJobsStore } from './jobs.store';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { DialogFocusDirective } from '../../../shared/ui/modal/dialog-focus.directive';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';

@Component({
  selector: 'app-admin-jobs', standalone: true, providers: [AdminJobsStore],
  imports: [SystemMessagePipe,TranslatePipe,PaginationComponent, DialogFocusDirective, SkeletonComponent],
  template: `
    <main class="shell py-8">
      <h1 class="text-3xl font-bold">{{ ('Job moderation' | t) }}</h1>
      <p class="mt-2 text-sm text-slate-600">{{ ('Review all jobs and close listings that should no longer accept applications.' | t) }}</p>
      @if (store.notice()) { <p role="status" class="mt-5 text-emerald-800">{{ (store.notice() | t) }}</p> }
      @if (store.error()) { <p role="alert" class="mt-5 text-red-800">{{ (store.error() | systemMessage) }} <button class="underline" (click)="store.load()">{{ ('Retry' | t) }}</button></p> }
      @if (store.loading()) {
        <p role="status" class="sr-only">{{ ('Loading jobs…' | t) }}</p>
        <div aria-hidden="true" class="card-surface mt-6 divide-y">
          @for (row of [1, 2, 3, 4, 5]; track row) {
            <div class="flex flex-wrap items-center justify-between gap-4 p-5">
              <div class="flex-1 space-y-2">
                <app-skeleton [height]="18" width="48%" />
                <app-skeleton [height]="14" width="60%" />
              </div>
              <app-skeleton [height]="44" width="104px" />
            </div>
          }
        </div>
      } @else {
        <section class="card-surface mt-6 divide-y">
          @for (job of store.items(); track job.id) {
            <article class="flex flex-wrap items-center justify-between gap-4 p-5">
              <div class="min-w-0"><h2 class="break-words font-bold">{{ job.title }}</h2><p class="mt-2 break-words text-sm text-slate-600">{{ job.companyName }} · {{ job.location }} · {{ (job.status | t) }}</p></div>
              <button class="min-h-11 rounded border px-4 py-2 disabled:opacity-50" [disabled]="job.status === 'CLOSED' || store.saving()" (click)="store.select(job)">{{ job.status === 'CLOSED' ? (('Closed' | t)) : (('Close job' | t)) }}</button>
            </article>
          } @empty { @if (!store.error()) { <p class="p-6">{{ ('No jobs on this page.' | t) }}</p> } }
        </section>
      }
      <app-pagination [page]="store.page()" [totalPages]="store.totalPages()" (pageChange)="store.load($event)" />
      @if (store.selected(); as job) {
        <div class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4">
          <section appDialogFocus (dismissed)="store.select(null)" aria-labelledby="close-job-title" class="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <h2 id="close-job-title" class="text-xl font-bold">{{ ('Close this job?' | t) }}</h2><p class="mt-4 break-words">{{ job.title }}</p>
            <p class="mt-3 text-sm text-slate-600">{{ ('New applications will stop. Existing applications are retained.' | t) }}</p>
            @if (store.actionError()) { <p role="alert" class="mt-4 text-red-800">{{ (store.actionError() | systemMessage) }}</p> }
            <div class="mt-6 flex flex-wrap gap-3"><button class="min-h-11 rounded border px-4 py-2" [disabled]="store.saving()" (click)="store.select(null)">{{ ('Cancel' | t) }}</button><button class="min-h-11 rounded bg-red-700 px-4 py-2 font-bold text-white" [disabled]="store.saving()" (click)="store.close()">{{ store.saving() ? (('Closing…' | t)) : (('Confirm close' | t)) }}</button></div>
          </section>
        </div>
      }
    </main>`,
})
export class AdminJobsComponent implements OnInit {
  protected readonly store = inject(AdminJobsStore);
  ngOnInit(): void { void this.store.load(); }
}
