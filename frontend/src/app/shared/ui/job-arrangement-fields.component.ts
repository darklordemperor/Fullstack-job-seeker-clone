import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LanguageService } from '../../core/i18n/language.service';
import { EmploymentType, WorkMode, employmentTypes, workModes } from '../../domain/job.model';

const labels:Record<string,readonly[string,string]>={
  FULL_TIME:['Full time','งานประจำ'],PART_TIME:['Part time','งานพาร์ตไทม์'],CONTRACT:['Contract','งานสัญญาจ้าง'],
  INTERNSHIP:['Internship','ฝึกงาน'],TEMPORARY:['Temporary','งานชั่วคราว'],ON_SITE:['On site','ทำงานที่สำนักงาน'],
  HYBRID:['Hybrid','ทำงานแบบผสม'],REMOTE:['Remote','ทำงานทางไกล'],NEWEST:['Newest first','ใหม่ที่สุดก่อน'],
  OLDEST:['Oldest first','เก่าที่สุดก่อน'],SALARY_HIGH:['Highest minimum salary','เงินเดือนขั้นต่ำสูงสุดก่อน'],SALARY_LOW:['Lowest minimum salary','เงินเดือนขั้นต่ำต่ำสุดก่อน'],
};
export function jobAttributeLabel(value:string|null|undefined,language:LanguageService):string {
  const pair=value?labels[value]:undefined;
  return pair?language.text(pair[0],pair[1]):language.text('Not specified','ไม่ระบุ');
}

@Component({
  selector:'app-job-arrangement-fields',standalone:true,imports:[FormsModule],changeDetection:ChangeDetectionStrategy.OnPush,
  template:`<div class="grid min-w-0 gap-4 sm:grid-cols-2">
    <label class="grid min-w-0 gap-2 text-sm font-semibold">{{ language.text('Employment type','ประเภทงาน') }}
      <select class="h-11 min-w-0 rounded-md border border-slate-300 bg-white px-3 text-slate-900" [ngModel]="employmentType()" (ngModelChange)="employmentTypeChange.emit($event)" [ngModelOptions]="{standalone:true}">
        <option [ngValue]="null">{{ filter()?language.text('Any employment type','ทุกประเภทงาน'):language.text('Not specified','ไม่ระบุ') }}</option>
        @for(type of types;track type){<option [ngValue]="type">{{ label(type) }}</option>}
      </select>
    </label>
    <label class="grid min-w-0 gap-2 text-sm font-semibold">{{ language.text('Work mode','รูปแบบการทำงาน') }}
      <select class="h-11 min-w-0 rounded-md border border-slate-300 bg-white px-3 text-slate-900" [ngModel]="workMode()" (ngModelChange)="workModeChange.emit($event)" [ngModelOptions]="{standalone:true}">
        <option [ngValue]="null">{{ filter()?language.text('Any work mode','ทุกรูปแบบ'):language.text('Not specified','ไม่ระบุ') }}</option>
        @for(mode of modes;track mode){<option [ngValue]="mode">{{ label(mode) }}</option>}
      </select>
    </label>
  </div>`,
})
export class JobArrangementFieldsComponent {
  readonly employmentType=input<EmploymentType|null>(null);readonly workMode=input<WorkMode|null>(null);readonly filter=input(true);
  readonly employmentTypeChange=output<EmploymentType|null>();readonly workModeChange=output<WorkMode|null>();
  protected readonly language=inject(LanguageService);protected readonly types=employmentTypes;protected readonly modes=workModes;
  protected label(value:string):string{return jobAttributeLabel(value,this.language);}
}
