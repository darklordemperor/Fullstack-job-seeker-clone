import { inject, Pipe, PipeTransform } from '@angular/core';
import { LanguageService } from '../../core/i18n/language.service';

@Pipe({
  name: 'timeAgo',
  standalone: true,
  pure:false,
})
export class TimeAgoPipe implements PipeTransform {
  private readonly language=inject(LanguageService);
  transform(value: string | Date | null | undefined): string {
    if (!value) {
      return '';
    }
    const date = new Date(value);
    if(!Number.isFinite(date.getTime()))return '';
    const days = Math.max(0, Math.floor((Date.now() - date.getTime()) / 86400000));
    if (days === 0) {
      return this.language.text('today','วันนี้');
    }
    if (days === 1) {
      return this.language.text('1 day ago','1 วันที่แล้ว');
    }
    return this.language.current()==='TH'?`${this.language.number(days)} วันที่แล้ว`:`${this.language.number(days)} days ago`;
  }
}
