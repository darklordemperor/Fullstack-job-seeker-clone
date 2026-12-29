import { SystemMessagePipe } from '../../../core/i18n/system-message.pipe';
import { LocaleNumberPipe } from '../../../core/i18n/locale-number.pipe';
import { ChangeDetectionStrategy, Component, effect, inject, untracked } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthStore } from '../../../core/auth/auth.store';
import { LanguageService } from '../../../core/i18n/language.service';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';
import { SalaryRangePipe } from '../../../shared/pipes/salary-range.pipe';
import { JobActionsComponent } from '../../jobs/job-actions.component';
import { RecommendationsStore } from './recommendations.store';

@Component({
  selector:'app-recommendations',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports: [SystemMessagePipe,LocaleNumberPipe,RouterLink,PaginationComponent,SalaryRangePipe,JobActionsComponent,SkeletonComponent],providers:[RecommendationsStore],
  host:{'(window:focus)':'reload()'},
  template:`<main class="shell max-w-5xl py-8 sm:py-12">
    <h1 class="text-3xl font-bold">{{ language.text('Recommended jobs','งานแนะนำสำหรับคุณ') }}</h1>
    <p class="mt-3 text-sm leading-6 text-slate-600">{{ language.text('Recommendations use your saved profile skills, location and expected salary. Each result explains its rule score.','คำแนะนำใช้ทักษะ สถานที่ และเงินเดือนที่คาดหวังในโปรไฟล์ที่บันทึกไว้ พร้อมเหตุผลของคะแนนแต่ละงาน') }}</p>
    <div class="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-blue-800"><a routerLink="/job-seeker/profile" class="inline-flex min-h-11 items-center underline">{{ language.text('Edit matching profile','แก้ไขโปรไฟล์ที่ใช้จับคู่') }}</a><a routerLink="/job-seeker/settings" class="inline-flex min-h-11 items-center underline">{{ language.text('Recommendation preferences','ตั้งค่าคำแนะนำงาน') }}</a><button class="min-h-11 underline" (click)="reload()">{{ language.text('Refresh recommendations','โหลดคำแนะนำใหม่') }}</button></div>
    @if(store.loading()){
      <p role="status" class="sr-only">{{ language.text('Matching your profile to open jobs…','กำลังจับคู่โปรไฟล์กับงานที่เปิดรับ…') }}</p>
      <div aria-hidden="true" class="mt-6 grid gap-4 sm:grid-cols-2">
        @for(row of [1,2,3,4];track row){
          <div class="card-surface p-6 space-y-3">
            <app-skeleton [height]="22" width="72%" />
            <app-skeleton [height]="16" width="44%" />
            <app-skeleton [height]="16" width="36%" />
            <app-skeleton [height]="16" width="48%" />
            <div class="pt-2 space-y-2">
              <app-skeleton [height]="18" width="56%" />
              <app-skeleton [height]="14" width="90%" />
              <app-skeleton [height]="14" width="78%" />
            </div>
            <div class="flex gap-3 pt-2">
              <app-skeleton [height]="44" width="120px" rounded="lg" />
              <app-skeleton [height]="44" width="104px" rounded="lg" />
            </div>
          </div>
        }
      </div>
    }
    @else if(store.error()){<p role="alert" class="card-surface mt-6 p-6 text-red-800">{{ (store.error() | systemMessage) }} <button class="min-h-11 underline" (click)="reload()">{{ language.text('Retry','ลองใหม่') }}</button></p>}
    @else if(store.enabled()===false){<section class="card-surface mt-6 p-6"><h2 class="font-bold">{{ language.text('Recommendations are off','ยังไม่ได้เปิดคำแนะนำงาน') }}</h2><p class="mt-3 text-sm leading-6">{{ language.text('Enable personalized recommendations in settings and save your choice. Discovery consent is separate.','เปิดคำแนะนำงานเฉพาะบุคคลในการตั้งค่าแล้วบันทึก โดยแยกจากความยินยอมให้ค้นพบโปรไฟล์') }}</p><a routerLink="/job-seeker/settings" class="mt-4 inline-flex min-h-11 items-center font-semibold text-blue-800 underline">{{ language.text('Open recommendation settings','เปิดการตั้งค่าคำแนะนำงาน') }}</a></section>}
    @else if(!store.hasCriteria()){<section class="card-surface mt-6 p-6"><h2 class="font-bold">{{ language.text('Add matching information first','เพิ่มข้อมูลสำหรับจับคู่งานก่อน') }}</h2><p class="mt-3 text-sm leading-6">{{ language.text('Add skills, a location or an expected salary with a three-letter currency to your profile.','เพิ่มทักษะ สถานที่ หรือเงินเดือนที่คาดหวังพร้อมรหัสสกุลเงินสามตัวในโปรไฟล์') }}</p><a routerLink="/job-seeker/profile" class="mt-4 inline-flex min-h-11 items-center text-blue-800 underline">{{ language.text('Update my profile','อัปเดตโปรไฟล์ของฉัน') }}</a></section>}
    @else{<section class="mt-6 grid gap-4 sm:grid-cols-2" [attr.aria-label]="language.text('Recommended results','ผลแนะนำงาน')">@for(item of store.items();track item.job.id){<article class="card-surface min-w-0 p-6"><h2 class="break-words text-lg font-bold"><a [routerLink]="['/jobs',item.job.id]" class="text-blue-800 underline">{{ item.job.title }}</a></h2><a [routerLink]="['/companies',item.job.employerId]" class="mt-2 inline-flex min-h-11 items-center text-sm text-blue-800 underline">{{ item.job.companyName }}</a><p class="mt-2 text-sm text-slate-600">{{ item.job.location }}</p><p class="mt-3 text-sm">{{ {min:item.job.salaryMin,max:item.job.salaryMax,currency:item.job.salaryCurrency??'THB'}|salaryRange }}</p>
      <h3 class="mt-5 font-bold">{{ language.text('Why this job','เหตุผลที่แนะนำงานนี้') }} · {{ language.text('Rule score','คะแนนตามกติกา') }} {{ (item.score | localNumber) }}/100</h3>
      <ul class="mt-3 list-inside list-disc space-y-2 break-words text-sm leading-6 text-slate-700">@if(item.matchedSkills.length){<li>{{ language.text('Your skill keywords appear in the job text: ','พบคำทักษะของคุณในชื่องานหรือรายละเอียด: ') }}{{ item.matchedSkills.join(', ') }}</li>}@if(item.locationMatch){<li>{{ language.text('Job location matches your profile location.','สถานที่ทำงานตรงกับสถานที่ในโปรไฟล์') }}</li>}@if(item.salaryMatch){<li>{{ language.text('Advertised salary overlaps your expected range in the same currency.','เงินเดือนที่ประกาศทับซ้อนกับช่วงที่คุณคาดหวังในสกุลเงินเดียวกัน') }}</li>}</ul>
      <div class="mt-5"><app-job-actions [jobId]="item.job.id" /></div>
    </article>}@empty{<div class="card-surface p-6 sm:col-span-2"><h2 class="font-bold">{{ language.text('No matching open jobs right now','ยังไม่มีงานที่เปิดรับและตรงกับข้อมูลตอนนี้') }}</h2><p class="mt-3 text-sm">{{ language.text('Update your profile or browse all jobs. Closed and already-applied jobs are excluded.','อัปเดตโปรไฟล์หรือค้นหางานทั้งหมด โดยไม่นำงานที่ปิดรับหรือสมัครแล้วมาแนะนำ') }}</p><a routerLink="/jobs" class="mt-4 inline-flex min-h-11 items-center text-blue-800 underline">{{ language.text('Browse all jobs','ดูงานทั้งหมด') }}</a></div>}</section><app-pagination [page]="store.page()" [totalPages]="store.totalPages()" (pageChange)="changePage($event)" />}
    <p class="mt-6 text-xs leading-6 text-slate-500">{{ language.text('Scoring: 10 points per literal skill keyword (up to 50), 25 for location and 25 for salary overlap. Matching is case-insensitive substring matching. This score is not a hiring probability. No recommendation email is sent.','ให้คะแนนคำทักษะที่พบคำละ 10 (สูงสุด 50) สถานที่ 25 และช่วงเงินเดือน 25 โดยค้นข้อความย่อยและไม่แยกตัวพิมพ์เล็กใหญ่ คะแนนไม่ใช่โอกาสได้รับงาน และไม่มีการส่งอีเมลแนะนำงาน') }}</p>
  </main>`,
})
export class RecommendationsComponent {
  protected readonly store=inject(RecommendationsStore);protected readonly language=inject(LanguageService);
  private readonly auth=inject(AuthStore);private readonly route=inject(ActivatedRoute);private readonly router=inject(Router);
  private readonly params=toSignal(this.route.queryParamMap);
  constructor(){effect(()=>{const params=this.params(),user=this.auth.user();if(!params||!user)return;const raw=Number(params.get('page')??0);untracked(()=>void this.store.load(Number.isInteger(raw)&&raw>=0?raw:0));});}
  protected reload():void{void this.store.load(this.store.page());}
  protected changePage(page:number):void{void this.router.navigate([],{relativeTo:this.route,queryParams:{page:page||null}});}
}
