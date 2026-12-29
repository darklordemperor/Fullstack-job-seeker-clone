import { LanguageService } from '../../core/i18n/language.service';
import { SystemMessagePipe } from '../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { NotificationTextPipe } from '../../core/i18n/notification-text.pipe';
import { LocaleNumberPipe } from '../../core/i18n/locale-number.pipe';
import { LocaleDatePipe } from '../../core/i18n/locale-date.pipe';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { NOTIFICATION_REPOSITORY } from '../../core/di/repository.tokens';
import { NotificationPreferences } from '../../domain/repositories/notification.repository.port';

import { RouterLink } from '@angular/router';
import { NotificationsStore } from '../../core/notifications/notifications.store';
import { PaginationComponent } from '../../shared/ui/pagination/pagination.component';
import { SkeletonComponent } from '../../shared/ui/skeleton/skeleton.component';
import { notificationTarget } from '../../domain/notification-target';

@Component({
  selector: 'app-notifications', standalone: true, imports: [NotificationTextPipe,SystemMessagePipe,TranslatePipe,LocaleNumberPipe,LocaleDatePipe,FormsModule,RouterLink, PaginationComponent, SkeletonComponent],
  template: `<main class="shell max-w-4xl py-8 sm:py-12">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div><p class="text-sm font-semibold text-blue-700">{{ ('Your workspace' | t) }}</p><h1 class="mt-2 text-3xl font-bold tracking-tight text-slate-950">{{ ('Notifications' | t) }}</h1>
      <p class="mt-3 max-w-xl text-sm leading-6 text-slate-600">{{ language.text('Stay up to date with job matches, applications and interviews. Open an update to see the latest details.','ติดตามงานที่ตรงเงื่อนไข ใบสมัคร และการสัมภาษณ์ เปิดรายการเพื่อดูข้อมูลล่าสุด') }}</p></div>
      <div class="flex flex-wrap gap-2">
        @if ((store.unreadCount() ?? 0) > 0) {
          <button type="button" class="min-h-11 rounded-lg border border-blue-200 bg-blue-50 px-4 text-sm font-semibold text-blue-900 hover:bg-blue-100 disabled:opacity-50" [disabled]="store.loading() || !!store.busyId()" (click)="store.markAllRead()">{{ language.text('Mark all read', 'อ่านทั้งหมด') }}</button>
        }
        <button type="button" class="min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50" (click)="togglePrefs()">{{ language.text('Preferences', 'ตั้งค่าการแจ้งเตือน') }}</button>
        <button type="button" class="min-h-11 rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-blue-900 hover:bg-blue-50 disabled:opacity-50" [disabled]="store.loading() || !!store.busyId()" (click)="store.load(store.page())">{{ ('Refresh' | t) }}</button>
      </div>
    </div>
    @if (showPrefs()) {
      <section class="card-surface mt-5 p-5" [attr.aria-label]="language.text('Notification preferences', 'ตั้งค่าการแจ้งเตือน')">
        <h2 class="text-sm font-bold">{{ language.text('Alert categories', 'ประเภทการแจ้งเตือน') }}</h2>
        <div class="mt-3 grid gap-2 sm:grid-cols-2 text-sm">
          <label class="flex items-center gap-2"><input type="checkbox" [ngModel]="prefs().applicationStatus" (ngModelChange)="patchPref('applicationStatus', $event)" /> {{ language.text('Application status updates', 'อัปเดตสถานะใบสมัคร') }}</label>
          <label class="flex items-center gap-2"><input type="checkbox" [ngModel]="prefs().interview" (ngModelChange)="patchPref('interview', $event)" /> {{ language.text('Interview schedules & changes', 'นัดหมายและการเปลี่ยนแปลงการสัมภาษณ์') }}</label>
          <label class="flex items-center gap-2"><input type="checkbox" [ngModel]="prefs().offer" (ngModelChange)="patchPref('offer', $event)" /> {{ language.text('Job offers', 'ข้อเสนอจ้างงาน') }}</label>
          <label class="flex items-center gap-2"><input type="checkbox" [ngModel]="prefs().message" (ngModelChange)="patchPref('message', $event)" /> {{ language.text('Direct messages', 'ข้อความสนทนา') }}</label>
          <label class="flex items-center gap-2"><input type="checkbox" [ngModel]="prefs().jobMatch" (ngModelChange)="patchPref('jobMatch', $event)" /> {{ language.text('Saved search & company job matches', 'งานใหม่ที่ตรงกับที่บันทึกหรือติดตาม') }}</label>
        </div>
        @if (prefsSaved()) { <p role="status" class="mt-3 text-xs font-semibold text-emerald-700">{{ language.text('Notification preferences saved.', 'บันทึกการตั้งค่าการแจ้งเตือนแล้ว') }}</p> }
        <div class="mt-4 flex justify-end">
          <button type="button" class="rounded-md bg-blue-800 px-4 py-2 text-xs font-bold text-white disabled:opacity-50" [disabled]="prefsSaving()" (click)="savePrefs()">{{ language.text('Save preferences', 'บันทึกการตั้งค่า') }}</button>
        </div>
      </section>
    }
    <section class="card-surface mt-7 overflow-hidden" [attr.aria-label]="('Notification inbox' | t)">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 p-4 sm:px-6">
        <div class="flex gap-2" role="group" [attr.aria-label]="('Notification filters' | t)">
          <button class="min-h-11 rounded-lg px-4 text-sm font-semibold" [class.bg-blue-800]="!store.unreadOnly()" [class.text-white]="!store.unreadOnly()" [attr.aria-pressed]="!store.unreadOnly()" [disabled]="!!store.busyId()" (click)="store.load(0,false)">{{ ('All updates' | t) }}</button>
          <button class="min-h-11 rounded-lg px-4 text-sm font-semibold" [class.bg-blue-800]="store.unreadOnly()" [class.text-white]="store.unreadOnly()" [attr.aria-pressed]="store.unreadOnly()" [disabled]="!!store.busyId()" (click)="store.load(0,true)">{{ ('Unread' | t) }}</button>
        </div>
        <p class="text-xs font-medium text-slate-600" aria-live="polite">@if (store.unreadCount() !== null) {  {{ (store.unreadCount() | localNumber) }} {{ ('unread' | t) }} } @else if (store.countError()) {  {{ ('Unread count unavailable' | t) }} }</p>
      </div>
      @if (store.actionError()) { <p role="alert" class="m-4 rounded-lg bg-red-50 p-4 text-sm text-red-800">{{ (store.actionError() | systemMessage) }}</p> }
      @if (store.loading()) {
        <p role="status" class="sr-only">{{ ('Loading notifications…' | t) }}</p>
        <ul class="divide-y divide-slate-100">
          @for (row of [1, 2, 3, 4]; track row) {
            <li class="flex gap-3 p-5 sm:gap-5 sm:p-6">
              <app-skeleton [height]="8" width="8px" rounded="full" />
              <div class="flex-1 space-y-3">
                <div class="flex items-center justify-between gap-4">
                  <app-skeleton [height]="18" width="48%" />
                  <app-skeleton [height]="14" width="110px" />
                </div>
                <app-skeleton [height]="14" width="85%" />
                <app-skeleton [height]="14" width="32%" />
              </div>
            </li>
          }
        </ul>
      }
      @else if (store.error()) { <div role="alert" class="p-10 text-center"><p class="text-red-800">{{ (store.error() | systemMessage) }}</p><button class="mt-4 min-h-11 rounded-lg border px-5 font-semibold text-blue-800" (click)="store.load(store.page())">{{ ('Try again' | t) }}</button></div> }
      @else {
        <ul class="divide-y divide-slate-100">
          @for (item of store.items(); track item.id) {
            <li class="flex min-w-0 gap-3 p-5 sm:gap-5 sm:p-6" [class.bg-blue-50/40]="!item.readAt">
              <span class="mt-2 h-2 w-2 shrink-0 rounded-full" [class.bg-blue-700]="!item.readAt" [class.bg-slate-200]="!!item.readAt" aria-hidden="true"></span>
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center justify-between gap-2"><h2 class="break-words font-semibold text-slate-950">{{ item | notificationText:'title' }} @if (!item.readAt) { <span class="ml-1 rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-900">{{ ('Unread' | t) }}</span> }</h2>
                  <time [attr.datetime]="item.createdAt" class="text-xs text-slate-500">{{ item.createdAt | localDate:'medium' }}</time></div>
                <p class="mt-2 break-words text-sm leading-6 text-slate-600">{{ item | notificationText }}</p>
                <div class="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                  @if (target(item.href); as destination) { <a [routerLink]="destination.path" [queryParams]="destination.queryParams" class="inline-flex min-h-11 items-center text-sm font-semibold text-blue-800 underline underline-offset-4">{{ ('View details' | t) }} <span class="sr-only">: {{ item | notificationText:'title' }}</span></a> }
                  @if (!item.readAt) { <button type="button" class="min-h-11 text-sm font-semibold text-slate-600 hover:text-blue-800 disabled:opacity-50" [disabled]="!!store.busyId()" (click)="store.markRead(item)">{{ store.busyId() === item.id ? (('Saving…' | t)) : (('Mark as read' | t)) }}</button> }
                  @else { <span class="inline-flex min-h-11 items-center text-xs text-slate-500">{{ ('Read' | t) }}</span> }
                </div>
              </div>
            </li>
          } @empty { <li class="px-6 py-14 text-center"><div class="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-xl text-blue-800" aria-hidden="true">✓</div><h2 class="text-lg font-bold">{{ store.unreadOnly() ? (('You’re all caught up' | t)) : (('No updates yet' | t)) }}</h2><p class="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">{{ store.unreadOnly() ? (('There are no unread notifications. You can still browse all your updates.' | t)) : (('New job matches and updates to your applications or interviews will appear here.' | t)) }}</p></li> }
        </ul>
      }
    </section>
    @if (!store.loading() && !store.error() && store.totalPages() > 1 && !store.busyId()) { <div class="mt-5"><app-pagination [page]="store.page()" [totalPages]="store.totalPages()" (pageChange)="store.load($event)" /></div> }
    <p class="mt-5 text-center text-xs leading-5 text-slate-500">{{ ('Opening an update keeps it unread until you choose Mark as read. Refresh to check for new updates.' | t) }}</p>
  </main>`,
})
export class NotificationsComponent implements OnInit {
  protected readonly language=inject(LanguageService);
  protected readonly target=notificationTarget;
  protected readonly store=inject(NotificationsStore);
  private readonly repo = inject(NOTIFICATION_REPOSITORY, { optional: true });
  protected readonly showPrefs = signal(false);
  protected readonly prefsSaving = signal(false);
  protected readonly prefsSaved = signal(false);
  protected readonly prefs = signal<NotificationPreferences>({ applicationStatus: true, interview: true, offer: true, message: true, jobMatch: true });

  ngOnInit(): void { void this.store.load(0,false); }

  protected async togglePrefs(): Promise<void> {
    const opening = !this.showPrefs();
    this.showPrefs.set(opening);
    this.prefsSaved.set(false);
    if (opening && this.repo?.getPreferences) {
      try {
        this.prefs.set(await firstValueFrom(this.repo.getPreferences()));
      } catch {
        // keep defaults
      }
    }
  }

  protected patchPref(key: keyof Omit<NotificationPreferences, 'updatedAt'>, value: boolean): void {
    this.prefs.update(current => ({ ...current, [key]: value }));
    this.prefsSaved.set(false);
  }

  protected async savePrefs(): Promise<void> {
    if (!this.repo?.savePreferences || this.prefsSaving()) return;
    this.prefsSaving.set(true);
    this.prefsSaved.set(false);
    try {
      const p = this.prefs();
      this.prefs.set(await firstValueFrom(this.repo.savePreferences({
        applicationStatus: p.applicationStatus,
        interview: p.interview,
        offer: p.offer,
        message: p.message,
        jobMatch: p.jobMatch,
      })));
      this.prefsSaved.set(true);
    } finally {
      this.prefsSaving.set(false);
    }
  }
}
