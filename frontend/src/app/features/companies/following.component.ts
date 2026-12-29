import { SystemMessagePipe } from '../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { LocaleNumberPipe } from '../../core/i18n/locale-number.pipe';
import { ChangeDetectionStrategy, Component, effect, inject, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthStore } from '../../core/auth/auth.store';
import { LanguageService } from '../../core/i18n/language.service';
import { PaginationComponent } from '../../shared/ui/pagination/pagination.component';
import { SkeletonComponent } from '../../shared/ui/skeleton/skeleton.component';
import { FollowingStore } from './following.store';

@Component({
  selector: 'app-following', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SystemMessagePipe,TranslatePipe,LocaleNumberPipe,RouterLink, PaginationComponent, SkeletonComponent], providers: [FollowingStore],
  template: `<main class="shell max-w-5xl py-8 sm:py-12">
    <h1 class="text-3xl font-bold">{{ language.text('Companies I follow','บริษัทที่ฉันติดตาม') }}</h1>
    <a routerLink="/companies" class="mt-4 inline-flex min-h-11 items-center text-blue-800 underline">{{ language.text('Explore companies','ค้นหาบริษัท') }}</a>
    @if(store.error()){<p role="alert" class="mt-4 text-red-800">{{ (store.error() | systemMessage) }} <button class="min-h-11 underline" (click)="store.load(store.page())">{{ language.text('Retry','ลองใหม่') }}</button></p>}
    @if(store.notice()){<p role="status" class="mt-4 text-emerald-800">{{ (store.notice() | t) }}</p>}
    @if(store.loading()){
      <p role="status" class="sr-only">{{ language.text('Loading followed companies…','กำลังโหลดบริษัทที่ติดตาม…') }}</p>
      <div aria-hidden="true" class="mt-6 grid gap-4 sm:grid-cols-2">
        @for(row of [1,2,3,4];track row){
          <div class="card-surface p-6 space-y-3">
            <app-skeleton [height]="22" width="62%" />
            <app-skeleton [height]="16" width="54%" />
            <app-skeleton [height]="20" width="48%" />
            <app-skeleton [height]="44" width="112px" rounded="lg" />
          </div>
        }
      </div>
    }
    @else{<div class="mt-6 grid gap-4 sm:grid-cols-2">@for(company of store.companies();track company.id){<article class="card-surface min-w-0 p-6">
      @if(company.available){<h2 class="break-words text-lg font-bold"><a [routerLink]="['/companies',company.id]" class="text-blue-800 underline">{{ company.companyName }}</a></h2><p class="mt-3 text-sm">{{ company.location }} · {{ (company.activeJobs | localNumber) }} {{ language.text('active jobs','งานที่เปิดรับ') }}</p>
        <label class="mt-4 flex items-center gap-3 text-sm"><input type="checkbox" [checked]="company.alertsEnabled" [disabled]="!!store.pending()" (change)="changeAlerts(company.id,$event)">{{ language.text('New job alerts','แจ้งเตือนงานใหม่') }}</label>
      }@else{<h2 class="font-bold">{{ language.text('Company unavailable','บริษัทไม่พร้อมแสดงข้อมูล') }}</h2><p class="mt-3 text-sm text-slate-600">{{ language.text('You can remove this company from your list.','คุณสามารถลบบริษัทนี้ออกจากรายการติดตามได้') }}</p>}
      <button class="mt-4 min-h-11 rounded border px-5 py-2" [disabled]="!!store.pending()" (click)="store.unfollow(company.id)">{{ language.text('Unfollow','เลิกติดตาม') }}</button>
    </article>}@empty{<p class="card-surface p-6 sm:col-span-2">{{ language.text('No followed companies yet.','ยังไม่มีบริษัทที่ติดตาม') }}</p>}</div>
    <app-pagination [page]="store.page()" [totalPages]="store.totalPages()" (pageChange)="store.load($event)" />}
  </main>`,
})
export class FollowingComponent {
  protected readonly store = inject(FollowingStore);
  protected readonly language = inject(LanguageService);
  private readonly auth = inject(AuthStore);
  protected async changeAlerts(id: string, event: Event): Promise<void> {
    const checkbox = event.target as HTMLInputElement;
    await this.store.update(id, checkbox.checked);
    checkbox.checked = this.store.companies().find(company => company.id === id)?.alertsEnabled ?? false;
  }
  constructor() { effect(() => { const user = this.auth.user(); untracked(() => { if (user) void this.store.load(); }); }); }
}
