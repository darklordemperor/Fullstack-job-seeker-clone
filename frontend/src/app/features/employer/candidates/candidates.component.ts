import { SystemMessagePipe } from '../../../core/i18n/system-message.pipe';
import { ChangeDetectionStrategy, Component, effect, inject, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthStore } from '../../../core/auth/auth.store';
import { LanguageService } from '../../../core/i18n/language.service';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';
import { CandidatesStore } from './candidates.store';

@Component({
  selector:'app-candidates',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports: [SystemMessagePipe,FormsModule,PaginationComponent,SkeletonComponent],providers:[CandidatesStore],
  host:{'(window:focus)':'reload()'},
  template:`<main class="shell max-w-5xl py-8 sm:py-12">
    <h1 class="text-3xl font-bold">{{ language.text('Find candidates','ค้นหาผู้สมัคร') }}</h1>
    <p class="mt-3 text-sm leading-6 text-slate-600">{{ language.text('Only candidates who allow discovery appear here. Contact details and private résumés are not shared.','แสดงเฉพาะผู้สมัครที่ยินยอมให้ค้นพบ โดยไม่เปิดเผยข้อมูลติดต่อหรือ résumé ส่วนตัว') }}</p>
    <form class="card-surface mt-6 grid gap-4 p-5 sm:grid-cols-3" (ngSubmit)="search()">
      <label class="grid gap-2 text-sm font-semibold">{{ language.text('Name or keyword','ชื่อหรือคำสำคัญ') }}<input name="q" maxlength="150" [(ngModel)]="query" class="min-h-11 min-w-0 rounded border px-3"></label>
      <label class="grid gap-2 text-sm font-semibold">{{ language.text('Candidate location','สถานที่ของผู้สมัคร') }}<input name="location" maxlength="180" [(ngModel)]="location" class="min-h-11 min-w-0 rounded border px-3"></label>
      <label class="grid gap-2 text-sm font-semibold">{{ language.text('Skill','ทักษะ') }}<input name="skill" maxlength="120" [(ngModel)]="skill" class="min-h-11 min-w-0 rounded border px-3"></label>
      <div class="flex flex-wrap gap-3 sm:col-span-3"><button class="min-h-11 rounded bg-blue-800 px-5 py-2 font-bold text-white">{{ language.text('Search candidates','ค้นหาผู้สมัคร') }}</button><button type="button" class="min-h-11 rounded border px-5 py-2" (click)="clear()">{{ language.text('Clear filters','ล้างตัวกรอง') }}</button><button type="button" class="min-h-11 px-5 py-2 text-blue-800 underline" (click)="reload()">{{ language.text('Refresh results','โหลดผลค้นหาใหม่') }}</button></div>
    </form>
    @if(store.loading()){
      <p role="status" class="sr-only">{{ language.text('Searching candidates…','กำลังค้นหาผู้สมัคร…') }}</p>
      <div aria-hidden="true" class="mt-6 grid gap-4 sm:grid-cols-2">
        @for(row of [1,2,3,4];track row){
          <div class="card-surface p-6 space-y-3">
            <app-skeleton [height]="22" width="56%" />
            <app-skeleton [height]="16" width="38%" />
            <app-skeleton [height]="14" width="100%" />
            <app-skeleton [height]="14" width="84%" />
            <div class="flex flex-wrap gap-2 pt-1">
              <app-skeleton [height]="24" width="72px" />
              <app-skeleton [height]="24" width="84px" />
            </div>
            <app-skeleton [height]="18" width="140px" />
          </div>
        }
      </div>
    }
    @else if(store.error()){<p role="alert" class="mt-6 text-red-800">{{ (store.error() | systemMessage) }} <button class="min-h-11 underline" (click)="reload()">{{ language.text('Retry','ลองใหม่') }}</button></p>}
    @else{<section class="mt-6 grid gap-4 sm:grid-cols-2" [attr.aria-label]="language.text('Candidate results','ผลค้นหาผู้สมัคร')">@for(candidate of store.items();track candidate.id){<article class="card-surface min-w-0 p-6"><h2 class="break-words text-lg font-bold">{{ candidate.displayName }}</h2><p class="mt-3 text-sm text-slate-600">{{ candidate.location }}</p><p class="mt-4 line-clamp-3 break-words text-sm leading-6">{{ candidate.summary }}</p><ul class="mt-4 flex flex-wrap gap-2">@for(skill of candidate.skills;track $index){<li class="max-w-full break-words rounded bg-blue-50 px-3 py-1 text-xs text-blue-900">{{ skill }}</li>}</ul><button class="mt-4 min-h-11 font-semibold text-blue-800 underline" (click)="store.view(candidate.id)">{{ language.text('View discovery profile','ดูข้อมูลที่เปิดให้ค้นพบ') }}</button></article>}@empty{<p class="card-surface p-6 sm:col-span-2">{{ language.text('No discoverable candidates match these filters.','ไม่พบผู้สมัครที่ยินยอมให้ค้นพบและตรงกับตัวกรอง') }}</p>}</section><app-pagination [page]="store.page()" [totalPages]="store.totalPages()" (pageChange)="changePage($event)" />}
    @if(store.detailLoading()){
      <p role="status" class="sr-only">{{ language.text('Checking current discovery consent…','กำลังตรวจสอบความยินยอมล่าสุด…') }}</p>
      <section class="card-surface mt-6 p-6 space-y-3">
        <app-skeleton [height]="24" width="42%" />
        <app-skeleton [height]="16" width="28%" />
        <app-skeleton [height]="14" width="95%" />
        <app-skeleton [height]="14" width="76%" />
      </section>
    }
    @if(store.detailError()){<p role="alert" class="mt-6 text-red-800">{{ (store.detailError() | systemMessage) }}</p>}
    @if(store.selected();as candidate){<section class="card-surface mt-6 p-6" [attr.aria-label]="language.text('Discovery profile','ข้อมูลที่เปิดให้ค้นพบ')"><div class="flex flex-wrap justify-between gap-3"><h2 class="break-words text-xl font-bold">{{ candidate.displayName }}</h2><button class="min-h-11 text-blue-800 underline" (click)="store.close()">{{ language.text('Close profile','ปิดข้อมูล') }}</button></div><p class="mt-3 text-sm">{{ candidate.location }}</p><p class="mt-4 whitespace-pre-line break-words text-sm leading-7">{{ candidate.summary }}</p><p class="mt-4 break-words text-sm">{{ candidate.skills.join(' · ') }}</p></section>}
  </main>`,
})
export class CandidatesComponent {
  protected readonly store=inject(CandidatesStore);protected readonly language=inject(LanguageService);
  private readonly auth=inject(AuthStore);private readonly route=inject(ActivatedRoute);private readonly router=inject(Router);
  private readonly params=toSignal(this.route.queryParamMap);
  protected query='';protected location='';protected skill='';
  constructor(){effect(()=>{const params=this.params(),user=this.auth.user();if(!params||!user)return;this.query=params.get('q')??'';this.location=params.get('location')??'';this.skill=params.get('skill')??'';const raw=Number(params.get('page')??0);untracked(()=>void this.store.load({q:this.query,location:this.location,skill:this.skill},Number.isInteger(raw)&&raw>=0?raw:0));});}
  protected reload():void{void this.store.load(this.store.filters(),this.store.page());}
  protected search():void{void this.router.navigate([],{relativeTo:this.route,queryParams:{q:this.query.trim()||null,location:this.location.trim()||null,skill:this.skill.trim()||null}});}
  protected clear():void{this.query='';this.location='';this.skill='';this.search();}
  protected changePage(page:number):void{void this.router.navigate([],{relativeTo:this.route,queryParams:{...this.store.filters(),page:page||null}});}
}
