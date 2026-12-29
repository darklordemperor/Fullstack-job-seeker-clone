import { SystemMessagePipe } from '../../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LocaleNumberPipe } from '../../../core/i18n/locale-number.pipe';
import { Component, ElementRef, OnInit, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SavedSearch, SavedSearchInput,EmailFrequency } from '../../../domain/saved-search.model';
import { SalaryRangePipe } from '../../../shared/pipes/salary-range.pipe';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';
import { SavedSearchesStore } from './saved-searches.store';
import { jobFiltersFromParams } from '../../../domain/job-search.rules';
import { jobSorts } from '../../../domain/job.model';
import { JobArrangementFieldsComponent,jobAttributeLabel } from '../../../shared/ui/job-arrangement-fields.component';
import { LanguageService } from '../../../core/i18n/language.service';
import { ShellUiService } from '../../../core/layout/shell-ui.service';

@Component({
  selector:'app-saved-searches',standalone:true,
  imports: [SystemMessagePipe,TranslatePipe,LocaleNumberPipe,FormsModule,RouterLink,SalaryRangePipe,PaginationComponent,JobArrangementFieldsComponent,SkeletonComponent],providers:[SavedSearchesStore],
  template:`<main class="shell py-8 sm:py-12">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div><p class="text-sm font-semibold text-blue-700">{{ ('Your job search' | t) }}</p><h1 class="mt-2 text-3xl font-bold tracking-tight">{{ ('Saved searches & alerts' | t) }}</h1>
        <p class="mt-3 max-w-2xl text-sm leading-6 text-slate-600">{{ language.text('Keep the searches that matter. Get an in-app update when a newly published job matches your criteria.','เก็บการค้นหาที่สำคัญ และรับการแจ้งเตือนในแอปเมื่องานที่เผยแพร่ใหม่ตรงกับเงื่อนไข') }}</p></div>
      <a routerLink="/notifications" class="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-5 text-sm font-semibold text-blue-800">{{ ('Open notifications' | t) }}</a>
    </div>
    <div class="mt-7 grid items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      <section #editor tabindex="-1" class="card-surface min-w-0 p-5 sm:p-6" [style.scroll-margin-top.px]="shell.navbarHeight()+16" [attr.aria-label]="store.editing()?(('Edit saved search' | t)):(('Create saved search' | t))">
        <h2 class="text-lg font-bold">{{ store.editing()?language.text('Edit saved search','แก้ไขการค้นหาที่บันทึกไว้'):language.text('Create a search','สร้างการค้นหา') }}</h2><p class="mt-2 text-xs leading-5 text-slate-500">{{ ('Use keywords, a location or a salary range. You can keep up to 20 searches.' | t) }}</p>
        @if(store.editing()&&!store.editing()?.enabled){<p class="mt-3 text-sm text-amber-800">{{ language.text('This search is paused. Editing does not resume alerts.','การค้นหานี้หยุดแจ้งเตือนอยู่ การแก้ไขจะไม่เปิดแจ้งเตือนอีกครั้ง') }}</p>}
        <form class="mt-5 grid gap-4" (ngSubmit)="save()" #form="ngForm">
          <fieldset class="contents" [disabled]="store.loading()||!!store.busy()">
          <label class="grid gap-2 text-sm font-semibold">{{ ('Search name' | t) }}<input class="h-11 min-w-0 rounded-lg border border-slate-300 px-3 font-normal" name="name" required maxlength="80" [(ngModel)]="draft.name" [placeholder]="('Bangkok engineering roles' | t)"></label>
          <label class="grid gap-2 text-sm font-semibold">{{ ('Keyword' | t) }}<input class="h-11 min-w-0 rounded-lg border border-slate-300 px-3 font-normal" name="query" maxlength="150" [(ngModel)]="draft.query" [placeholder]="('Java, designer, analyst…' | t)"></label>
          <label class="grid gap-2 text-sm font-semibold">{{ ('Location' | t) }}<input class="h-11 min-w-0 rounded-lg border border-slate-300 px-3 font-normal" name="location" maxlength="100" [(ngModel)]="draft.location" [placeholder]="('Bangkok' | t)"></label>
          <fieldset><legend class="text-sm font-semibold">{{ ('Advertised salary range' | t) }}</legend>
            <div class="mt-2 grid grid-cols-2 gap-3">
              <label class="grid min-w-0 gap-1 text-xs text-slate-600">{{ ('Minimum salary' | t) }}<input class="h-11 w-full min-w-0 rounded-lg border border-slate-300 px-3 text-sm" type="number" min="0" max="2147483647" step="1" name="salaryMin" [(ngModel)]="draft.salaryMin"></label>
              <label class="grid min-w-0 gap-1 text-xs text-slate-600">{{ ('Maximum salary' | t) }}<input class="h-11 w-full min-w-0 rounded-lg border border-slate-300 px-3 text-sm" type="number" min="0" max="2147483647" step="1" name="salaryMax" [(ngModel)]="draft.salaryMax"></label>
            </div>
            <label class="mt-3 grid gap-1 text-xs text-slate-600">{{ ('Currency' | t) }}<input class="h-11 min-w-0 rounded-lg border border-slate-300 px-3 text-sm uppercase" name="currency" maxlength="3" [(ngModel)]="draft.currency" placeholder="THB"></label>
            <p class="mt-2 text-xs leading-5 text-slate-500">{{ ('Matches overlapping advertised ranges in this currency. No currency conversion is applied.' | t) }}</p>
          </fieldset>
          <app-job-arrangement-fields [employmentType]="draft.employmentType??null" (employmentTypeChange)="draft.employmentType=$event" [workMode]="draft.workMode??null" (workModeChange)="draft.workMode=$event" />
          <label class="grid gap-2 text-sm font-semibold">{{ language.text('Sort by','เรียงตาม') }}<select class="h-11 min-w-0 rounded-lg border bg-white px-3" name="sort" [(ngModel)]="draft.sort">@for(sort of sorts;track sort){<option [ngValue]="sort">{{ label(sort) }}</option>}</select></label>
          <fieldset class="grid gap-3 rounded-lg border border-slate-200 p-4"><legend class="px-1 text-sm font-bold">{{ language.text('Alert channels','ช่องทางแจ้งเตือน') }}</legend>
            <label class="flex items-center gap-3 text-sm"><input type="checkbox" name="inAppEnabled" [(ngModel)]="draft.inAppEnabled">{{ language.text('In-app alerts','แจ้งเตือนในแอป') }}</label>
            <label class="flex items-center gap-3 text-sm"><input type="checkbox" name="emailEnabled" [(ngModel)]="draft.emailEnabled">{{ language.text('Email alerts','แจ้งเตือนทางอีเมล') }}</label>
            @if(draft.emailEnabled){
              <label class="grid gap-2 text-sm">{{ language.text('Email frequency','ความถี่อีเมล') }}<select class="h-11 min-w-0 rounded border bg-white px-3" name="emailFrequency" [(ngModel)]="draft.emailFrequency">@for(frequency of frequencies;track frequency){<option [ngValue]="frequency">{{ frequencyLabel(frequency) }}</option>}</select></label>
              <p class="text-xs leading-5 text-slate-600">{{ language.text('Email requires your verified sign-in address. Daily and weekly digests use UTC boundaries.','ต้องยืนยันอีเมลเข้าสู่ระบบก่อนเปิดใช้งาน อีเมลรายวันและรายสัปดาห์ใช้เวลา UTC') }}</p>
              <a routerLink="/account/security" target="_blank" rel="noopener" class="text-sm text-blue-800 underline">{{ language.text('Verify email in Account security','ยืนยันอีเมลในหน้าความปลอดภัยบัญชี') }}</a>
            }
            <p class="text-xs leading-5 text-slate-600">{{ language.text('Choose channels explicitly. In-app alerts are immediate. Changes cancel unsent old matches and never send historical jobs.','เลือกช่องทางที่ต้องการเอง การแจ้งเตือนในแอปจะส่งทันที การเปลี่ยนเงื่อนไขจะยกเลิกรายการเก่าที่ยังไม่ส่ง และไม่ส่งงานย้อนหลัง') }}</p>
          </fieldset>
          @if(prefillError()){<p role="alert" class="text-sm text-red-800">{{ (prefillError() | systemMessage) }}</p><button type="button" class="min-h-11 underline" (click)="resetDraft()">{{ ('Reset form' | t) }}</button>}
          <button type="submit" class="min-h-11 rounded-lg bg-blue-800 px-4 text-sm font-semibold text-white disabled:opacity-50" [disabled]="form.invalid || store.loading() || !!store.busy() || (!store.editing()&&store.items().length>=20)">{{ store.busy()?language.text('Saving…','กำลังบันทึก…'):store.editing()?language.text('Save changes','บันทึกการเปลี่ยนแปลง'):(draft.inAppEnabled||draft.emailEnabled)?language.text('Save search & enable alerts','บันทึกการค้นหาและเปิดแจ้งเตือน'):language.text('Save search','บันทึกการค้นหา') }}</button>
          @if(store.editing()){<button type="button" class="min-h-11 underline" [disabled]="!!store.busy()" (click)="resetDraft()">{{ language.text('Cancel editing','ยกเลิกการแก้ไข') }}</button>}
          </fieldset>
        </form>
      </section>
      <section class="min-w-0 space-y-4" [attr.aria-label]="('Saved searches' | t)">
        <div class="flex items-center justify-between gap-3"><h2 class="text-lg font-bold">{{ ('Your searches' | t) }} <span class="text-sm font-normal text-slate-500">{{ store.items().length }}/20</span></h2><button class="min-h-11 px-3 text-sm font-semibold text-blue-800" [disabled]="store.loading() || !!store.busy()" (click)="store.load()">{{ ('Refresh' | t) }}</button></div>
        @if(store.notice()){<p role="status" class="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">{{ (store.notice() | t) }}</p>}
        @if(store.actionError()){<p role="alert" class="rounded-lg bg-red-50 p-4 text-sm text-red-800">{{ (store.actionError() | systemMessage) }}</p>}
        @if(store.loading()){
          <p role="status" class="sr-only">{{ ('Loading saved searches…' | t) }}</p>
          <div aria-hidden="true" class="space-y-4">
            @for(row of [1,2,3];track row){
              <div class="card-surface p-5 sm:p-6 space-y-4">
                <div class="flex items-start justify-between gap-3">
                  <app-skeleton [height]="20" width="52%" />
                  <app-skeleton [height]="24" width="84px" rounded="full" />
                </div>
                <div class="flex flex-wrap gap-2">
                  <app-skeleton [height]="28" width="110px" />
                  <app-skeleton [height]="28" width="96px" />
                  <app-skeleton [height]="28" width="88px" />
                </div>
                <div class="flex flex-wrap gap-4">
                  <app-skeleton [height]="18" width="52px" />
                  <app-skeleton [height]="18" width="92px" />
                  <app-skeleton [height]="18" width="96px" />
                </div>
              </div>
            }
          </div>
        }
        @else if(store.error()){<div role="alert" class="card-surface p-6 text-red-800">{{ (store.error() | systemMessage) }} <button class="min-h-11 underline" (click)="store.load()">{{ ('Try again' | t) }}</button></div>}
        @else {
          @for(item of store.items();track item.id){
            <article class="card-surface min-w-0 p-5 sm:p-6">
              <div class="flex flex-wrap items-start justify-between gap-3"><h3 class="min-w-0 max-w-full break-words text-base font-bold">{{ item.name }}</h3><span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold" [class.text-emerald-800]="item.enabled&&((item.inAppEnabled??true)||item.emailEnabled)">{{ !item.enabled?(('Paused' | t)):((item.inAppEnabled??true)||item.emailEnabled)?(('Alerts on' | t)):(('Alerts off' | t)) }}</span></div>
              <div class="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
                @if(item.query){<span class="max-w-full break-words rounded-md bg-slate-50 px-3 py-2">{{ ('Keyword:' | t) }} {{ item.query }}</span>}
                @if(item.location){<span class="max-w-full break-words rounded-md bg-slate-50 px-3 py-2">{{ ('Location:' | t) }} {{ item.location }}</span>}
                @if(item.salaryMin!==null || item.salaryMax!==null){<span class="rounded-md bg-slate-50 px-3 py-2">{{ {min:item.salaryMin,max:item.salaryMax,currency:item.currency}|salaryRange }}</span>}
                @if(item.currency&&item.salaryMin===null&&item.salaryMax===null){<span class="rounded-md bg-slate-50 px-3 py-2">{{ item.currency }}</span>}
                @if(item.employmentType){<span class="rounded-md bg-slate-50 px-3 py-2">{{ label(item.employmentType) }}</span>}
                @if(item.workMode){<span class="rounded-md bg-slate-50 px-3 py-2">{{ label(item.workMode) }}</span>}
                <span class="rounded-md bg-slate-50 px-3 py-2">{{ label(item.sort??'NEWEST') }}</span>
                @if(item.inAppEnabled??true){<span class="rounded-md bg-blue-50 px-3 py-2">{{ language.text('In-app','ในแอป') }}</span>}
                @if(item.emailEnabled){<span class="rounded-md bg-blue-50 px-3 py-2">{{ language.text('Email','อีเมล') }} · {{ frequencyLabel(item.emailFrequency??'IMMEDIATE') }}</span>}
              </div>
              <div class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                <button class="min-h-11 text-sm font-semibold text-blue-800 underline" [disabled]="!!store.busy()" (click)="edit(item)">{{ language.text('Edit','แก้ไข') }}<span class="sr-only">: {{ item.name }}</span></button>
                <button class="min-h-11 text-sm font-semibold text-blue-800 underline underline-offset-4" (click)="store.matches(item)">{{ ('View matches' | t) }}<span class="sr-only">: {{ item.name }}</span></button>
                <button class="min-h-11 text-sm font-semibold text-slate-600 disabled:opacity-50" [disabled]="!!store.busy()" (click)="store.toggle(item)">{{ item.enabled?(('Pause alerts' | t)):(('Resume alerts' | t)) }}<span class="sr-only">: {{ item.name }}</span></button>
                <button class="min-h-11 text-sm font-semibold text-red-700" [disabled]="!!store.busy()" (click)="confirmDelete.set(item.id)">{{ ('Delete' | t) }}<span class="sr-only">: {{ item.name }}</span></button>
              </div>
              @if(confirmDelete()===item.id){<div class="mt-3 rounded-lg border border-red-100 bg-red-50 p-3 text-sm"><p>{{ ('Delete this search? Existing notifications will be kept.' | t) }}</p><div class="mt-2 flex gap-4"><button class="min-h-11 font-semibold text-red-800" [disabled]="!!store.busy()" (click)="store.remove(item);confirmDelete.set('')">{{ ('Confirm delete' | t) }}</button><button class="min-h-11 text-slate-600" (click)="confirmDelete.set('')">{{ ('Keep search' | t) }}</button></div></div>}
            </article>
          } @empty {<div class="card-surface px-6 py-12 text-center"><h3 class="text-lg font-bold">{{ ('Your next opportunity starts here' | t) }}</h3><p class="mt-2 text-sm leading-6 text-slate-500">{{ language.text('Create your first saved search to collect relevant opportunities and receive alerts in your notification inbox.','บันทึกการค้นหาแรกเพื่อรวบรวมงานที่เกี่ยวข้องและรับการแจ้งเตือนในกล่องข้อความ') }}</p></div>}
        }
        <p class="text-xs leading-5 text-slate-500">{{ language.text('Alerts cover future first publications. Pausing or resuming does not send older jobs. Matching several searches still produces one alert per job.','แจ้งเตือนเฉพาะงานที่เผยแพร่ใหม่ในอนาคต การหยุดหรือเปิดอีกครั้งไม่ส่งงานย้อนหลัง แม้ตรงกับหลายการค้นหาก็แจ้งเตือนงานละหนึ่งครั้ง') }}</p>
      </section>
    </div>
    @if(store.selected();as selected){
      <section class="mt-8 border-t border-slate-200 pt-7" [attr.aria-label]="('Matching jobs' | t)">
        <h2 class="break-words text-xl font-bold">{{ ('Matches for' | t) }} {{ selected.name }}</h2><p class="mt-2 text-sm text-slate-500">{{ ('Currently active opportunities, including jobs published before you saved this search.' | t) }}</p>
        @if(store.resultsLoading()){
          <p role="status" class="sr-only">{{ ('Loading matching jobs…' | t) }}</p>
          <div aria-hidden="true" class="mt-4 grid gap-4 md:grid-cols-2">
            @for(row of [1,2,3,4];track row){
              <div class="card-surface p-5 space-y-3">
                <app-skeleton [height]="20" width="68%" />
                <app-skeleton [height]="16" width="52%" />
                <app-skeleton [height]="16" width="38%" />
              </div>
            }
          </div>
        }
        @else if(store.resultsError()){<div role="alert" class="mt-4 rounded-lg bg-red-50 p-4 text-red-800">{{ (store.resultsError() | systemMessage) }} <button class="min-h-11 underline" (click)="store.matches(selected,store.page())">{{ ('Retry matches' | t) }}</button></div>}
        @else {<p class="mt-4 text-xs text-slate-500">{{ (store.total() | localNumber) }} {{ ('matches' | t) }}</p><div class="mt-3 grid gap-4 md:grid-cols-2">
          @for(job of store.jobs();track job.id){<article class="card-surface min-w-0 p-5"><h3 class="break-words font-bold"><a [routerLink]="['/jobs',job.id]" class="text-blue-800 underline">{{ job.title }}</a></h3><p class="mt-2 text-sm text-slate-600">{{ job.companyName }} @if(job.companyName && job.location){ · }  {{ job.location }}</p><p class="mt-2 text-sm">{{ {min:job.salaryMin,max:job.salaryMax,currency:job.salaryCurrency||'THB'}|salaryRange }}</p></article>}
          @empty {<p class="card-surface p-8 text-sm text-slate-500 md:col-span-2">{{ ('No active matches yet. Your saved criteria are ready for future opportunities.' | t) }}</p>}
        </div><div class="mt-5"><app-pagination [page]="store.page()" [totalPages]="store.totalPages()" (pageChange)="store.matches(selected,$event)" /></div>}
      </section>
    }
  </main>`,
})
export class SavedSearchesComponent implements OnInit {
  protected readonly store=inject(SavedSearchesStore);
  protected readonly confirmDelete=signal('');
  private readonly route=inject(ActivatedRoute);
  protected readonly language=inject(LanguageService);protected readonly sorts=jobSorts;
  protected readonly shell=inject(ShellUiService);
  private readonly editor=viewChild<ElementRef<HTMLElement>>('editor');
  protected readonly frequencies:EmailFrequency[]=['IMMEDIATE','DAILY','WEEKLY'];
  private readonly initial=jobFiltersFromParams(this.route.snapshot.queryParamMap);
  protected readonly prefillError=signal(this.initial.error);
  protected draft:SavedSearchInput={name:'',query:this.initial.filters.q??'',location:this.initial.filters.location??'',salaryMin:this.initial.filters.salaryMin??null,salaryMax:this.initial.filters.salaryMax??null,currency:this.initial.filters.currency??'',employmentType:this.initial.filters.employmentType??null,workMode:this.initial.filters.workMode??null,sort:this.initial.filters.sort??'NEWEST',inAppEnabled:false,emailEnabled:false,emailFrequency:'IMMEDIATE'};
  protected label(value:string):string{return jobAttributeLabel(value,this.language);}
  protected frequencyLabel(value:EmailFrequency):string{return value==='DAILY'?this.language.text('Daily (00:00 UTC)','รายวัน (00:00 UTC)'):value==='WEEKLY'?this.language.text('Weekly (Monday 00:00 UTC)','รายสัปดาห์ (จันทร์ 00:00 UTC)'):this.language.text('Immediately','ทันที');}
  protected edit(item:SavedSearch):void {
    if(!this.store.startEdit(item))return;this.prefillError.set(null);
    this.draft={name:item.name,query:item.query,location:item.location,salaryMin:item.salaryMin,salaryMax:item.salaryMax,currency:item.currency,employmentType:item.employmentType??null,workMode:item.workMode??null,sort:item.sort??'NEWEST',inAppEnabled:item.inAppEnabled??true,emailEnabled:item.emailEnabled??false,emailFrequency:item.emailFrequency??'IMMEDIATE'};
    this.editor()?.nativeElement.focus({preventScroll:true});this.editor()?.nativeElement.scrollIntoView({block:'start'});
  }
  protected resetDraft():void{this.store.cancelEdit();this.prefillError.set(null);this.draft={name:'',query:'',location:'',salaryMin:null,salaryMax:null,currency:'',employmentType:null,workMode:null,sort:'NEWEST',inAppEnabled:false,emailEnabled:false,emailFrequency:'IMMEDIATE'};}
  ngOnInit():void{void this.store.load();}
  protected async save():Promise<void>{if(this.prefillError())return;const saved=this.store.editing()?await this.store.update(this.draft):await this.store.create(this.draft);if(saved)this.resetDraft();}
}
