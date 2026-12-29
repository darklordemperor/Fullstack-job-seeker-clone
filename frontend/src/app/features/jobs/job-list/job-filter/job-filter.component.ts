import { SystemMessagePipe } from '../../../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { Component, ElementRef, computed, linkedSignal, HostListener, inject, input, OnInit, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LanguageService } from '../../../../core/i18n/language.service';
import { ShellUiService } from '../../../../core/layout/shell-ui.service';
import { JobFilter, JobSort, jobSorts } from '../../../../domain/job.model';
import { jobSearchError } from '../../../../domain/job-search.rules';
import { JobArrangementFieldsComponent,jobAttributeLabel } from '../../../../shared/ui/job-arrangement-fields.component';

@Component({
  selector: 'app-job-filter',
  standalone: true,
  imports: [SystemMessagePipe,TranslatePipe,FormsModule,JobArrangementFieldsComponent],
  template: `
    <section
      class="jobsdb-search-bar z-30 border-b border-blue-950/40 shadow-md transition-all duration-300"
      [class.sticky]="!advancedOpen()"
      [class.py-2]="shell.searchCompact()"
      [class.py-4]="!shell.searchCompact()"
      [style.top.px]="shell.navbarHeight()"
    >
      <form class="shell grid items-center gap-3 md:grid-cols-[1fr_260px_auto]" (ngSubmit)="submit()">
        <input
          #keywordInput
          class="rounded-md border-0 bg-white px-4 text-sm shadow-sm transition-all duration-300"
          [class.h-9]="shell.searchCompact()"
          [class.h-11]="!shell.searchCompact()"
          [placeholder]="language.text('Job title or keyword', 'ตำแหน่งงานหรือคำค้นหา')"
          [ngModel]="keyword()"
          (ngModelChange)="keyword.set($event)"
          name="keyword"
          [attr.aria-label]="('Job keyword' | t)"
        >
        <input
          class="rounded-md border-0 bg-white px-4 text-sm shadow-sm transition-all duration-300"
          [class.h-9]="shell.searchCompact()"
          [class.h-11]="!shell.searchCompact()"
          [placeholder]="language.text('Location', 'สถานที่ทำงาน')"
          [ngModel]="location()"
          (ngModelChange)="location.set($event)"
          name="location"
          [attr.aria-label]="('Job location' | t)"
        >
        <button type="submit" class="rounded-md bg-pink-600 px-8 text-sm font-bold text-white transition-all duration-300" [class.h-9]="shell.searchCompact()" [class.h-11]="!shell.searchCompact()">

          {{ language.text('Search', 'ค้นหา') }}
        </button>
        <details #advancedDetails class="min-w-0 text-white md:col-span-3" (toggle)="advancedOpen.set(advancedDetails.open)">
          <summary class="cursor-pointer py-2 text-sm font-semibold">{{ language.text('More filters & sorting','ตัวกรองเพิ่มเติมและการเรียงลำดับ') }}</summary>
          <div class="grid max-h-[60vh] gap-4 overflow-y-auto py-3">
            <app-job-arrangement-fields [employmentType]="employmentType()" (employmentTypeChange)="employmentType.set($event)" [workMode]="workMode()" (workModeChange)="workMode.set($event)" />
            <div class="grid min-w-0 gap-3 sm:grid-cols-3">
              <label class="grid min-w-0 gap-2 text-sm">{{ language.text('Minimum salary','เงินเดือนต่ำสุด') }}<input type="number" min="0" max="2147483647" step="1" name="salaryMin" class="h-11 min-w-0 rounded-md bg-white px-3 text-slate-900" [ngModel]="salaryMin()" (ngModelChange)="salaryMin.set($event)"></label>
              <label class="grid min-w-0 gap-2 text-sm">{{ language.text('Maximum salary','เงินเดือนสูงสุด') }}<input type="number" min="0" max="2147483647" step="1" name="salaryMax" class="h-11 min-w-0 rounded-md bg-white px-3 text-slate-900" [ngModel]="salaryMax()" (ngModelChange)="salaryMax.set($event)"></label>
              <label class="grid min-w-0 gap-2 text-sm">{{ language.text('Currency','สกุลเงิน') }}<input name="currency" maxlength="3" placeholder="THB" class="h-11 min-w-0 rounded-md bg-white px-3 uppercase text-slate-900" [ngModel]="currency()" (ngModelChange)="currency.set($event)"></label>
            </div>
            <div class="grid min-w-0 gap-3 sm:grid-cols-2">
              <label class="grid min-w-0 gap-2 text-sm">{{ language.text('Sort by','เรียงตาม') }}<select name="sort" class="h-11 min-w-0 rounded-md bg-white px-3 text-slate-900" [ngModel]="sort()" (ngModelChange)="sort.set($event)">@for(value of sorts;track value){<option [ngValue]="value">{{ label(value) }}</option>}</select></label>
              <label class="grid min-w-0 gap-2 text-sm">{{ language.text('Posted within','ประกาศภายใน') }}<select name="postedWithinDays" class="h-11 min-w-0 rounded-md bg-white px-3 text-slate-900" [ngModel]="postedWithinDays()" (ngModelChange)="postedWithinDays.set($event)">
                <option [ngValue]="null">{{ language.text('Any time','ทุกช่วงเวลา') }}</option>
                <option [ngValue]="1">{{ language.text('Last 24 hours','24 ชั่วโมงล่าสุด') }}</option>
                <option [ngValue]="7">{{ language.text('Last 7 days','7 วันล่าสุด') }}</option>
                <option [ngValue]="30">{{ language.text('Last 30 days','30 วันล่าสุด') }}</option>
              </select></label>
            </div>
            <p class="text-xs">{{ language.text('Salary ranges overlap inclusively. Salary sorting requires one currency and uses the advertised minimum; undisclosed minima appear last.','จับคู่ช่วงเงินเดือนที่ทับซ้อนกัน การเรียงเงินเดือนต้องเลือกสกุลเงินเดียวและใช้เงินเดือนขั้นต่ำ งานที่ไม่ระบุขั้นต่ำอยู่ท้ายรายการ') }}</p>
          </div>
        </details>
        @if(error()){<p role="alert" class="rounded bg-white p-3 text-sm text-red-800 md:col-span-3">{{ (error() | systemMessage) }}</p>}
      </form>
      @if (hasFilters()) {
        <div class="shell mt-3 flex flex-wrap gap-2 text-xs text-white">
          @if (filters().q) { <span class="rounded-full border border-white/70 px-3 py-1">{{ filters().q }}</span> }
          @if (filters().location) { <span class="rounded-full border border-white/70 px-3 py-1">{{ filters().location }}</span> }
          @if(filters().employmentType){<span class="rounded-full border border-white/70 px-3 py-1">{{ label(filters().employmentType!) }}</span>}
          @if(filters().workMode){<span class="rounded-full border border-white/70 px-3 py-1">{{ label(filters().workMode!) }}</span>}
          @if(filters().salaryMin!=null||filters().salaryMax!=null||filters().currency){<span class="rounded-full border border-white/70 px-3 py-1">{{ filters().salaryMin??'—' }} – {{ filters().salaryMax??'—' }} {{ filters().currency }}</span>}
          @if(filters().sort&&filters().sort!=='NEWEST'){<span class="rounded-full border border-white/70 px-3 py-1">{{ label(filters().sort!) }}</span>}
          @if(filters().postedWithinDays){<span class="rounded-full border border-white/70 px-3 py-1">{{ language.text('Last ' + filters().postedWithinDays + 'd', filters().postedWithinDays + ' วันล่าสุด') }}</span>}
          <button type="button" class="underline" (click)="error.set(null);search.emit({page: 0, size: 8})">{{ language.text('Clear filters','ล้างตัวกรอง') }}</button>
        </div>
      }
    </section>
  `,
})
export class JobFilterComponent implements OnInit {
  readonly filters = input<JobFilter>({});
  readonly search = output<JobFilter>();
  protected readonly language = inject(LanguageService);
  protected readonly shell = inject(ShellUiService);
  private readonly keywordInput = viewChild<ElementRef<HTMLInputElement>>('keywordInput');
  protected readonly keyword = linkedSignal(()=>this.filters().q??'');
  protected readonly location = linkedSignal(()=>this.filters().location??'');
  protected readonly salaryMin=linkedSignal(()=>this.filters().salaryMin??null);
  protected readonly salaryMax=linkedSignal(()=>this.filters().salaryMax??null);
  protected readonly currency=linkedSignal(()=>this.filters().currency??'');
  protected readonly employmentType=linkedSignal(()=>this.filters().employmentType??null);
  protected readonly workMode=linkedSignal(()=>this.filters().workMode??null);
  protected readonly sort=linkedSignal<JobSort>(()=>this.filters().sort??'NEWEST');
  protected readonly postedWithinDays=linkedSignal<number|null>(()=>this.filters().postedWithinDays??null);
  protected readonly sorts=jobSorts;protected readonly error=signal<string|null>(null);
  protected readonly advancedOpen=signal(false);
  protected readonly hasFilters=computed(()=>{const f=this.filters();return !!(f.q||f.location||f.currency||f.salaryMin!=null||f.salaryMax!=null||f.employmentType||f.workMode||f.postedWithinDays||(f.sort&&f.sort!=='NEWEST'));});
  protected label(value:string):string{return jobAttributeLabel(value,this.language);}

  ngOnInit(): void {
    this.onScroll();
  }

  @HostListener('window:scroll')
  protected onScroll(): void {
    this.shell.searchCompact.set(window.scrollY > 180);
  }

  @HostListener('window:keydown', ['$event'])
  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    event.preventDefault();
    this.keywordInput()?.nativeElement.focus();
  }

  protected submit(): void {
    const filters:JobFilter={q:this.keyword().trim(),location:this.location().trim(),salaryMin:this.salaryMin(),salaryMax:this.salaryMax(),currency:this.currency().trim().toUpperCase(),employmentType:this.employmentType(),workMode:this.workMode(),sort:this.sort(),postedWithinDays:this.postedWithinDays(),page:0,size:8};
    const error=jobSearchError(filters);this.error.set(error);if(!error)this.search.emit(filters);
  }

}
