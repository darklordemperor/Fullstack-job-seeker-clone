import { inject, Pipe, PipeTransform } from '@angular/core';
import { InboxNotification } from '../../domain/notification.model';
import { LanguageService } from './language.service';

@Pipe({name:'notificationText',standalone:true,pure:false})
export class NotificationTextPipe implements PipeTransform {
  private readonly language=inject(LanguageService);
  transform(item:InboxNotification,part:'title'|'message'='message'):string {
    const value=item[part];if(this.language.current()==='EN')return value;
    if(part==='title'){const translated=this.language.translate(value);return translated===value&&/[A-Za-z]/.test(value)&&!/[\u0E00-\u0E7F]/.test(value)?'การแจ้งเตือน':translated;}
    const translate=this.language.translate(value);if(translate!==value)return translate;
    const applied='A candidate applied for ',matched='A new job matches your saved searches: ';
    if(item.kind==='NEW_APPLICATION'&&value.startsWith(applied)&&value.endsWith('.'))return 'มีผู้สมัครตำแหน่ง '+value.slice(applied.length,-1);
    if(item.kind==='JOB_MATCH'&&value.startsWith(matched)&&value.endsWith('.'))return 'งานใหม่ที่ตรงกับการค้นหาของคุณ: '+value.slice(matched.length,-1);
    if(item.kind==='APPLICATION_STATUS'){
      const status=/^Your application for ([\s\S]*) is now (SUBMITTED|REVIEWING|REJECTED|HIRED|WITHDRAWN)\.$/.exec(value);
      if(status)return 'ใบสมัครตำแหน่ง '+status[1]+' เปลี่ยนเป็น '+this.language.translate(status[2]);
      const withdrawal=/^A candidate withdrew their application for ([\s\S]*)\.$/.exec(value);
      if(withdrawal)return 'ผู้สมัครถอนใบสมัครตำแหน่ง '+withdrawal[1];
    }
    // Legacy company alerts combine two arbitrary names without structured fields.
    // Do not guess a delimiter inside a user-authored company or job name.
    if(item.kind==='COMPANY_JOB')return 'บริษัทที่คุณติดตามเผยแพร่งานใหม่ เปิดรายละเอียดเพื่อดูตำแหน่งและบริษัท';
    return 'เปิดรายละเอียดเพื่อดูข้อมูลล่าสุด';
  }
}
