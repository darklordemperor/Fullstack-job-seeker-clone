import { inject, Pipe, PipeTransform } from '@angular/core';
import { LanguageService } from './language.service';

/** System errors only: user-authored content must never use this fallback. */
@Pipe({name:'systemMessage',standalone:true,pure:false})
export class SystemMessagePipe implements PipeTransform {
  private readonly language=inject(LanguageService);
  transform(value:string|null|undefined):string{return this.language.message(value);}
}
