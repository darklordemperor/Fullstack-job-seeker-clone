import { LocaleNumberPipe } from '../../core/i18n/locale-number.pipe';
import { ChangeDetectionStrategy, Component, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { COMPANY_REPOSITORY } from '../../core/di/repository.tokens';
import { LanguageService } from '../../core/i18n/language.service';
import { CompanyCard } from '../../domain/company.model';
import { PaginationComponent } from '../../shared/ui/pagination/pagination.component';
import { SkeletonComponent } from '../../shared/ui/skeleton/skeleton.component';

@Component({
  selector: 'app-companies', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocaleNumberPipe,FormsModule, RouterLink, PaginationComponent, SkeletonComponent],
  template: `<main class="shell max-w-5xl py-8 sm:py-12">
    <h1 class="text-3xl font-bold">{{ language.text('Explore companies','ค้นหาบริษัท') }}</h1>
    <form class="mt-6 flex flex-wrap gap-3" (ngSubmit)="search()">
      <label class="min-w-0 flex-1 text-sm font-semibold">{{ language.text('Company name or location','ชื่อบริษัทหรือสถานที่') }}
        <input name="query" maxlength="150" [(ngModel)]="query" class="mt-2 min-h-11 w-full rounded border p-3">
      </label><button class="min-h-11 self-end rounded bg-blue-800 px-6 py-3 font-bold text-white">{{ language.text('Search','ค้นหา') }}</button>
    </form>
    @if(loading()){
      <p role="status" class="sr-only">{{ language.text('Loading companies…','กำลังโหลดบริษัท…') }}</p>
      <div aria-hidden="true" class="mt-6 grid gap-4 sm:grid-cols-2">
        @for(row of [1,2,3,4];track row){
          <div class="card-surface p-6 space-y-3">
            <app-skeleton [height]="22" width="65%" />
            <app-skeleton [height]="16" width="45%" />
            <app-skeleton [height]="16" width="35%" />
          </div>
        }
      </div>
    }
    @else if(error()){<p role="alert" class="mt-6 text-red-800">{{ language.text('Unable to load companies.','โหลดบริษัทไม่สำเร็จ') }} <button class="min-h-11 underline" (click)="reload()">{{ language.text('Retry','ลองใหม่') }}</button></p>}
    @else{<div class="mt-6 grid gap-4 sm:grid-cols-2">@for(company of companies();track company.id){
      <article class="card-surface min-w-0 p-6"><h2 class="break-words text-lg font-bold"><a [routerLink]="['/companies',company.id]" class="text-blue-800 underline">{{ company.companyName }}</a></h2><p class="mt-3 text-sm text-slate-600">{{ company.location }}</p><p class="mt-3 text-sm">{{ (company.activeJobs | localNumber) }} {{ language.text('active jobs','งานที่เปิดรับ') }}</p></article>
    }@empty{<p class="card-surface p-6 sm:col-span-2">{{ language.text('No companies match your search.','ไม่พบบริษัทที่ตรงกับการค้นหา') }}</p>}</div>
    <app-pagination [page]="page()" [totalPages]="totalPages()" (pageChange)="changePage($event)" />}
  </main>`,
})
export class CompaniesComponent {
  protected readonly language = inject(LanguageService);
  private readonly repo = inject(COMPANY_REPOSITORY);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.queryParamMap);
  protected query = '';
  protected readonly companies = signal<CompanyCard[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal(false);
  protected readonly page = signal(0);
  protected readonly totalPages = signal(1);
  private version = 0;
  constructor() { effect(() => { const params = this.params(); if (!params) return; const raw = Number(params.get('page') ?? 0); this.query = params.get('q') ?? ''; untracked(() => void this.load(Number.isInteger(raw) && raw >= 0 ? raw : 0)); }); }
  private async load(page: number): Promise<void> {
    const version = ++this.version; this.loading.set(true); this.error.set(false);
    try { const result = await firstValueFrom(this.repo.directory(this.query, page)); if (version !== this.version) return; this.companies.set(result.content); this.page.set(result.page); this.totalPages.set(result.totalPages); }
    catch { if (version === this.version) { this.companies.set([]); this.error.set(true); } }
    finally { if (version === this.version) this.loading.set(false); }
  }
  protected reload(): void { void this.load(this.page()); }
  protected search(): void { void this.router.navigate([], { relativeTo: this.route, queryParams: { q: this.query.trim() || null } }); }
  protected changePage(page: number): void { void this.router.navigate([], { relativeTo: this.route, queryParams: { q: this.query.trim() || null, page: page || null } }); }
}
