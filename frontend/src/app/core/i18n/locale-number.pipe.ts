import { inject, Pipe, PipeTransform } from '@angular/core';
import { LanguageService } from './language.service';

@Pipe({name:'localNumber',standalone:true,pure:false})
export class LocaleNumberPipe implements PipeTransform {
  private readonly language=inject(LanguageService);
  transform(value:number|string|null|undefined,digits='1.0-3'):string {return this.language.number(value,digits);}
}
