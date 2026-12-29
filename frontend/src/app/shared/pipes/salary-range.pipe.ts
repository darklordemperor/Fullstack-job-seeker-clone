import { inject, Pipe, PipeTransform } from '@angular/core';
import { LanguageService } from '../../core/i18n/language.service';
import { SalaryRange } from '../../domain/job.model';

@Pipe({
  name: 'salaryRange',
  standalone: true,
  pure:false,
})
export class SalaryRangePipe implements PipeTransform {
  private readonly language=inject(LanguageService);
  transform(range: SalaryRange | null | undefined): string {
    if (!range) {
      return this.language.text('Salary undisclosed','ไม่ระบุเงินเดือน');
    }
    const currency = range.currency || 'THB';
    const min = range.min ?? null;
    const max = range.max ?? null;
    if (min !== null && max !== null) {
      return `${currency} ${this.language.number(min)} - ${this.language.number(max)}`;
    }
    if (min !== null) {
      return `${currency} ${this.language.number(min)}+`;
    }
    if (max !== null) {
      return `${this.language.text('Up to','ไม่เกิน')} ${currency} ${this.language.number(max)}`;
    }
    return this.language.text('Salary undisclosed','ไม่ระบุเงินเดือน');
  }
}
