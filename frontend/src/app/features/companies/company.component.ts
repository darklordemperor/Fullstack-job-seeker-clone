import { SystemMessagePipe } from '../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { LocaleNumberPipe } from '../../core/i18n/locale-number.pipe';
import { ChangeDetectionStrategy,Component,effect,inject,linkedSignal,signal,untracked } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute,Router,RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { combineLatest, firstValueFrom } from 'rxjs';
import { COMPANY_REPOSITORY } from '../../core/di/repository.tokens';
import { CompanyHighlights, CompanyReviewsSummary } from '../../domain/repositories/company.repository.port';
import { LocaleDatePipe } from '../../core/i18n/locale-date.pipe';
import { CompanyStore } from './company.store';
import { AuthStore } from '../../core/auth/auth.store';
import { LanguageService } from '../../core/i18n/language.service';
import { PaginationComponent } from '../../shared/ui/pagination/pagination.component';
import { SkeletonComponent } from '../../shared/ui/skeleton/skeleton.component';
import { SalaryRangePipe } from '../../shared/pipes/salary-range.pipe';
import { jobAttributeLabel } from '../../shared/ui/job-arrangement-fields.component';

@Component({
  selector:'app-company',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  providers:[CompanyStore],imports: [SystemMessagePipe,TranslatePipe,LocaleNumberPipe,LocaleDatePipe,FormsModule,RouterLink,PaginationComponent,SalaryRangePipe,SkeletonComponent],
  template:`<main class="shell max-w-5xl py-8 sm:py-12">
    <a routerLink="/companies" class="min-h-11 text-sm font-semibold text-blue-800 underline">{{ language.text('Browse companies','ค้นหาบริษัท') }}</a>
    @if(store.loading()){
      <p role="status" class="sr-only">{{ language.text('Loading company…','กำลังโหลดบริษัท…') }}</p>
      <section class="card-surface mt-5 p-6 sm:p-8 space-y-3">
        <app-skeleton [height]="32" width="52%" />
        <app-skeleton [height]="16" width="32%" />
        <app-skeleton [height]="16" width="24%" />
        <div class="pt-3 space-y-2">
          <app-skeleton [height]="14" width="100%" />
          <app-skeleton [height]="14" width="90%" />
          <app-skeleton [height]="14" width="72%" />
        </div>
      </section>
      <section class="card-surface mt-5 p-6 space-y-3">
        <app-skeleton [height]="20" width="38%" />
        <app-skeleton [height]="16" width="55%" />
        <app-skeleton [height]="44" width="160px" rounded="lg" />
      </section>
      <div aria-hidden="true" class="mt-8 grid gap-4 sm:grid-cols-2">
        @for(row of [1,2,3,4];track row){
          <div class="card-surface p-5 space-y-3">
            <app-skeleton [height]="20" width="70%" />
            <app-skeleton [height]="16" width="60%" />
            <app-skeleton [height]="16" width="40%" />
          </div>
        }
      </div>
    }
    @else if(store.error()){<div role="alert" class="card-surface mt-6 p-6 text-red-800">{{ (store.error() | systemMessage) }} <button class="min-h-11 underline" (click)="reload()">{{ language.text('Retry','ลองใหม่') }}</button></div>}
    @else if(store.profile();as company){
      <section class="card-surface mt-5 p-6 sm:p-8"><h1 class="break-words text-3xl font-bold">{{ company.companyName }}</h1><p class="mt-3 text-slate-600">{{ company.location }}</p>
        <p class="mt-3 text-sm">{{ (company.activeJobs | localNumber) }} {{ language.text('active jobs','งานที่เปิดรับ') }}</p>
        @if(company.website){<a [href]="company.website" target="_blank" rel="noopener noreferrer" class="mt-4 inline-flex min-h-11 items-center break-all font-semibold text-blue-800 underline">{{ language.text('Company website','เว็บไซต์บริษัท') }}</a>}
        @if(company.description){<p class="mt-5 whitespace-pre-line break-words text-sm leading-7 text-slate-700">{{ company.description }}</p>}
        @if(highlights(); as h){
          @if(h.industry || h.companySize || h.foundedYear || h.benefits.length){
            <div class="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <div class="flex flex-wrap gap-4">
                @if(h.industry){ <span><strong>{{ language.text('Industry:', 'อุตสาหกรรม:') }}</strong> {{ h.industry }}</span> }
                @if(h.companySize){ <span><strong>{{ language.text('Size:', 'ขนาดบริษัท:') }}</strong> {{ h.companySize }}</span> }
                @if(h.foundedYear){ <span><strong>{{ language.text('Founded:', 'ก่อตั้งปี:') }}</strong> {{ h.foundedYear }}</span> }
              </div>
              @if(h.benefits.length){
                <div class="mt-3 flex flex-wrap gap-2">
                  @for(b of h.benefits; track b){
                    <span class="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-800">{{ b }}</span>
                  }
                </div>
              }
            </div>
          }
        }
      </section>
      <section class="card-surface mt-5 p-6" [attr.aria-label]="language.text('Company following','การติดตามบริษัท')">
        @if(auth.isJobSeeker()){
          @if(store.followError()){<p role="alert" class="text-red-800">{{ (store.followError() | systemMessage) }} <button class="min-h-11 underline" (click)="reload()">{{ language.text('Retry','ลองใหม่') }}</button></p>}
          @else if(store.follow();as follow){
            <h2 class="font-bold">{{ follow.following?language.text('You follow this company','คุณติดตามบริษัทนี้อยู่'):language.text('Follow this company','ติดตามบริษัทนี้') }}</h2>
            <label class="mt-4 flex items-center gap-3 text-sm"><input type="checkbox" [disabled]="store.busy()" [(ngModel)]="alertsEnabled">{{ language.text('Notify me about new company jobs','แจ้งเตือนเมื่อบริษัทมีงานใหม่') }}</label>
            <p class="mt-3 text-xs leading-5 text-slate-500">{{ language.text('In-app alerts only for future first publications. Existing jobs are not sent.','แจ้งเตือนในแอปเฉพาะงานที่เผยแพร่ใหม่ในอนาคต ไม่ส่งงานย้อนหลัง') }}</p>
            <div class="mt-4 flex flex-wrap gap-3"><button class="min-h-11 rounded bg-blue-800 px-5 py-2 font-bold text-white" [disabled]="store.busy()" (click)="store.saveFollow(alertsEnabled())">{{ follow.following?language.text('Save alert preference','บันทึกการแจ้งเตือน'):language.text('Follow company','ติดตามบริษัท') }}</button>
              @if(follow.following){<button class="min-h-11 rounded border px-5 py-2" [disabled]="store.busy()" (click)="store.unfollow()">{{ language.text('Unfollow','เลิกติดตาม') }}</button>}
              <a routerLink="/job-seeker/following" class="inline-flex min-h-11 items-center text-blue-800 underline">{{ language.text('Companies I follow','บริษัทที่ฉันติดตาม') }}</a></div>
          }
        }@else if(!auth.isAuthenticated()){
          <a routerLink="/auth/login" [queryParams]="{returnUrl:'/companies/'+company.id}" class="inline-flex min-h-11 items-center font-semibold text-blue-800 underline">{{ language.text('Sign in to follow','เข้าสู่ระบบเพื่อติดตาม') }}</a>
        }@else{<p class="text-sm text-slate-600">{{ language.text('Company following is available to job seeker accounts.','บัญชีผู้สมัครงานสามารถติดตามบริษัทได้') }}</p>}
        @if(store.actionError()){<p role="alert" class="mt-4 text-red-800">{{ (store.actionError() | systemMessage) }}</p>}
        @if(store.notice()){<p role="status" class="mt-4 text-emerald-800">{{ (store.notice() | t) }}</p>}
      </section>
      <section class="mt-8" [attr.aria-label]="language.text('Company jobs','งานของบริษัท')"><h2 class="text-xl font-bold">{{ language.text('Open opportunities','งานที่เปิดรับ') }}</h2>
        @if(store.jobsError()){<p role="alert" class="mt-5 text-red-800">{{ (store.jobsError() | systemMessage) }} <button class="min-h-11 underline" (click)="reload()">{{ language.text('Retry','ลองใหม่') }}</button></p>}
        @else{<div class="mt-4 grid gap-4 sm:grid-cols-2">@for(job of store.jobs();track job.id){<article class="card-surface min-w-0 p-5"><h3 class="break-words font-bold"><a [routerLink]="['/jobs',job.id]" class="text-blue-800 underline">{{ job.title }}</a></h3><p class="mt-3 text-sm text-slate-600">{{ job.location }} · {{ label(job.employmentType) }} · {{ label(job.workMode) }}</p><p class="mt-3 text-sm">{{ {min:job.salaryMin,max:job.salaryMax,currency:job.salaryCurrency??'THB'}|salaryRange }}</p></article>}@empty{<p class="card-surface p-6 text-sm text-slate-600 sm:col-span-2">{{ language.text('No active jobs right now. You can follow for future opportunities.','ยังไม่มีงานที่เปิดรับ สามารถติดตามเพื่อรอโอกาสใหม่ได้') }}</p>}</div>
          <div class="mt-5"><app-pagination [page]="store.page()" [totalPages]="store.totalPages()" (pageChange)="changePage($event)" /></div>}
      </section>
      <section class="card-surface mt-8 p-6" [attr.aria-label]="language.text('Company reviews','รีวิวบริษัท')">
        <div class="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 class="text-xl font-bold">{{ language.text('Employee & candidate reviews', 'รีวิวและคะแนนบริษัท') }}</h2>
            @if (reviewsSummary(); as summary) {
              <p class="mt-1 text-sm text-slate-600">
                @if (summary.reviewCount > 0) {
                  <strong class="text-amber-600">★ {{ summary.averageRating }}</strong> / 5 · {{ summary.reviewCount | localNumber }} {{ language.text('reviews', 'รีวิว') }}
                } @else {
                  {{ language.text('No reviews yet. Be the first to share your experience.', 'ยังไม่มีรีวิว เป็นคนแรกที่แบ่งปันประสบการณ์ของคุณ') }}
                }
              </p>
            }
          </div>
          @if (auth.isJobSeeker()) {
            <button type="button" class="rounded-md border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-900" (click)="reviewFormOpen.set(!reviewFormOpen())">
              {{ reviewFormOpen() ? language.text('Close form', 'ปิดฟอร์ม') : language.text('Write a review', 'เขียนรีวิว') }}
            </button>
          }
        </div>
        @if (reviewNotice()) { <p role="status" class="mt-3 text-xs font-semibold text-emerald-700">{{ reviewNotice() }}</p> }
        @if (reviewError()) { <p role="alert" class="mt-3 text-xs font-semibold text-red-700">{{ reviewError() }}</p> }
        @if (reviewFormOpen() && auth.isJobSeeker()) {
          <form class="mt-4 grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4" (ngSubmit)="submitReview(company.id)">
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="grid gap-1 text-xs font-semibold">{{ language.text('Rating (1–5)', 'คะแนน (1–5 ดาว)') }}
                <select name="rating" class="rounded border bg-white px-3 py-2 text-sm" [ngModel]="reviewRating()" (ngModelChange)="reviewRating.set(+$event)">
                  <option [value]="5">5 ★</option><option [value]="4">4 ★</option><option [value]="3">3 ★</option><option [value]="2">2 ★</option><option [value]="1">1 ★</option>
                </select>
              </label>
              <label class="grid gap-1 text-xs font-semibold">{{ language.text('Headline', 'หัวข้อรีวิว') }}
                <input name="reviewTitle" required maxlength="140" class="rounded border bg-white px-3 py-2 text-sm" [ngModel]="reviewTitle()" (ngModelChange)="reviewTitle.set($event)" />
              </label>
            </div>
            <label class="grid gap-1 text-xs font-semibold">{{ language.text('Pros', 'ข้อดี') }}
              <textarea name="reviewPros" maxlength="1000" class="rounded border bg-white p-2.5 text-sm" [ngModel]="reviewPros()" (ngModelChange)="reviewPros.set($event)"></textarea>
            </label>
            <label class="grid gap-1 text-xs font-semibold">{{ language.text('Cons', 'ข้อสังเกต') }}
              <textarea name="reviewCons" maxlength="1000" class="rounded border bg-white p-2.5 text-sm" [ngModel]="reviewCons()" (ngModelChange)="reviewCons.set($event)"></textarea>
            </label>
            <div>
              <button type="submit" class="rounded-md bg-blue-800 px-4 py-2 text-xs font-bold text-white disabled:opacity-50" [disabled]="reviewBusy() || !reviewTitle().trim()">
                {{ language.text('Save review', 'บันทึกรีวิว') }}
              </button>
            </div>
          </form>
        }
        @if (reviewsSummary()?.reviews?.length) {
          <div class="mt-5 space-y-4">
            @for (rev of reviewsSummary()!.reviews; track rev.id) {
              <article class="rounded-lg border border-slate-200 p-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">★ {{ rev.rating }}/5</span>
                    <h3 class="font-bold text-slate-900">{{ rev.title }}</h3>
                  </div>
                  <div class="flex items-center gap-3 text-xs text-slate-500">
                    <span>{{ rev.createdAt | localDate:'mediumDate' }}</span>
                    @if (rev.mine) {
                      <button type="button" class="font-semibold text-red-700 underline" [disabled]="reviewBusy()" (click)="removeOwnReview(company.id)">
                        {{ language.text('Delete', 'ลบ') }}
                      </button>
                    }
                  </div>
                </div>
                @if (rev.pros) { <p class="mt-2 text-sm text-emerald-900"><strong>{{ language.text('Pros:', 'ข้อดี:') }}</strong> {{ rev.pros }}</p> }
                @if (rev.cons) { <p class="mt-1 text-sm text-slate-700"><strong>{{ language.text('Cons:', 'ข้อสังเกต:') }}</strong> {{ rev.cons }}</p> }
              </article>
            }
          </div>
        }
      </section>
    }
  </main>`,
})
export class CompanyComponent {
  protected readonly store=inject(CompanyStore);protected readonly auth=inject(AuthStore);protected readonly language=inject(LanguageService);
  private readonly companyRepo = inject(COMPANY_REPOSITORY, { optional: true });
  protected readonly highlights = signal<CompanyHighlights | null>(null);
  protected readonly reviewsSummary = signal<CompanyReviewsSummary | null>(null);
  protected readonly reviewFormOpen = signal(false);
  protected readonly reviewRating = signal(5);
  protected readonly reviewTitle = signal('');
  protected readonly reviewPros = signal('');
  protected readonly reviewCons = signal('');
  protected readonly reviewBusy = signal(false);
  protected readonly reviewNotice = signal('');
  protected readonly reviewError = signal('');
  private readonly route=inject(ActivatedRoute);private readonly router=inject(Router);
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly params=toSignal(combineLatest([this.route.paramMap,this.route.queryParamMap]));
  protected readonly alertsEnabled=linkedSignal(()=>this.store.follow()?.alertsEnabled??false);
  constructor(){
    effect(()=>{const params=this.params(),user=this.auth.user()?.id;void user;if(!params)return;const raw=Number(params[1].get('page')??0),page=Number.isInteger(raw)&&raw>=0?raw:0,id=params[0].get('id')??'',candidate=this.auth.isJobSeeker();untracked(()=>void this.store.load(id,page,candidate));});
    effect(()=>{
      const company = this.store.profile();
      if (!company) return;
      if (this.companyRepo?.highlights) {
        void firstValueFrom(this.companyRepo.highlights(company.id)).then(h => this.highlights.set(h)).catch(() => this.highlights.set(null));
      }
      void this.loadReviews(company.id);
      const fullTitle = `${company.companyName} — JobsDB`;
      const desc = (company.description ?? `${company.companyName} (${company.activeJobs} active jobs)`).slice(0, 160);
      this.titleService.setTitle(fullTitle);
      this.metaService.updateTag({ name: 'description', content: desc });
      this.metaService.updateTag({ property: 'og:title', content: fullTitle });
      this.metaService.updateTag({ property: 'og:description', content: desc });
      this.metaService.updateTag({ property: 'og:type', content: 'profile' });
      this.metaService.updateTag({ name: 'twitter:card', content: 'summary' });
    });
  }
  protected reload():void{void this.store.load(this.store.id(),this.store.page(),this.auth.isJobSeeker());}
  protected changePage(page:number):void{void this.router.navigate([],{relativeTo:this.route,queryParams:{page:page||null}});}
  protected label(value:string|null|undefined):string{return jobAttributeLabel(value,this.language);}

  private async loadReviews(companyId: string): Promise<void> {
    if (!this.companyRepo?.reviews) return;
    try {
      this.reviewsSummary.set(await firstValueFrom(this.companyRepo.reviews(companyId)));
    } catch {
      this.reviewsSummary.set(null);
    }
  }

  protected async submitReview(companyId: string): Promise<void> {
    if (!this.companyRepo?.saveReview || this.reviewBusy()) return;
    this.reviewBusy.set(true);
    this.reviewNotice.set('');
    this.reviewError.set('');
    try {
      await firstValueFrom(this.companyRepo.saveReview(companyId, {
        rating: this.reviewRating(),
        title: this.reviewTitle(),
        pros: this.reviewPros(),
        cons: this.reviewCons(),
      }));
      this.reviewFormOpen.set(false);
      this.reviewTitle.set('');
      this.reviewPros.set('');
      this.reviewCons.set('');
      this.reviewNotice.set(this.language.text('Your review has been saved.', 'บันทึกรีวิวของคุณเรียบร้อยแล้ว'));
      await this.loadReviews(companyId);
    } catch {
      this.reviewError.set(this.language.text('Unable to save review right now.', 'ไม่สามารถบันทึกรีวิวได้ในขณะนี้'));
    } finally {
      this.reviewBusy.set(false);
    }
  }

  protected async removeOwnReview(companyId: string): Promise<void> {
    if (!this.companyRepo?.deleteReview || this.reviewBusy()) return;
    this.reviewBusy.set(true);
    this.reviewNotice.set('');
    this.reviewError.set('');
    try {
      await firstValueFrom(this.companyRepo.deleteReview(companyId));
      this.reviewNotice.set(this.language.text('Review deleted.', 'ลบรีวิวเรียบร้อยแล้ว'));
      await this.loadReviews(companyId);
    } catch {
      this.reviewError.set(this.language.text('Unable to delete review.', 'ไม่สามารถลบรีวิวได้'));
    } finally {
      this.reviewBusy.set(false);
    }
  }
}
