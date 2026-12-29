import { inject, Pipe, PipeTransform } from '@angular/core';
import { LanguageService } from './language.service';

@Pipe({name:'localDate',standalone:true,pure:false})
export class LocaleDatePipe implements PipeTransform {
  private readonly language=inject(LanguageService);
  transform(value:string|Date|number|null|undefined,format='mediumDate',timezone?:string):string {return this.language.date(value,format,timezone);}
}
