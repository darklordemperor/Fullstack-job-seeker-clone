import { Injectable, signal } from '@angular/core';
import { TH_TEXT } from './th.catalog';
import { BILINGUAL_TEXT } from './bilingual.catalog';

export type AppLanguage = 'EN' | 'TH';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly storageKey = 'jobsdb-language';
  readonly current = signal<AppLanguage>(this.restore());
  private readonly numbers=new Map<string,Intl.NumberFormat>();
  private readonly dates=new Map<string,Intl.DateTimeFormat>();
  private readonly translations:Readonly<Record<string,string>>={...TH_TEXT,...BILINGUAL_TEXT};
  private readonly originals=new Map(Object.entries(this.translations).map(([en,th])=>[th,en]));

  set(language: AppLanguage): void {
    this.current.set(language);
    try{localStorage.setItem(this.storageKey, language);}catch{/* Keep this session usable when preference storage is blocked. */}
  }

  text(en: string, th: string): string {
    this.originals.set(th,en);
    return this.current() === 'TH' ? th : en;
  }

  translate(value:string|number|null|undefined):string {
    if(value===null||value===undefined)return '';
    if(typeof value==='number')return this.number(value);
    const key=value.replace(/\s+/g,' ').trim();
    return this.current()==='TH'?(this.translations[key]??value):(this.originals.get(key)??value);
  }

  message(value:string|null|undefined):string {
    if(!value)return '';
    const translated=this.translate(value);
    return this.current()==='TH'&&translated===value&&/[A-Za-z]/.test(value)&&!/[\u0E00-\u0E7F]/.test(value)
      ?'ดำเนินการไม่สำเร็จ กรุณาตรวจข้อมูลและลองใหม่':translated;
  }

  locale():string {return this.current()==='TH'?'th-TH':'en-US';}

  number(value:number|string|null|undefined,digits='1.0-3'):string {
    if(value===null||value===undefined||value==='')return '';
    const number=Number(value);if(!Number.isFinite(number))return String(value);
    const match=/^(\d+)\.(\d+)-(\d+)$/.exec(digits),integer=Math.max(1,Math.min(21,Number(match?.[1]??1))),minimum=Math.min(20,Number(match?.[2]??0)),maximum=Math.max(minimum,Math.min(20,Number(match?.[3]??3)));
    const key=this.locale()+':'+integer+':'+minimum+':'+maximum;
    let formatter=this.numbers.get(key);if(!formatter){formatter=new Intl.NumberFormat(this.locale(),{minimumIntegerDigits:integer,minimumFractionDigits:minimum,maximumFractionDigits:maximum});this.numbers.set(key,formatter);}
    return formatter.format(number);
  }

  date(value:string|Date|number|null|undefined,format='mediumDate',timezone?:string):string {
    if(value===null||value===undefined||value==='')return '';
    const dateOnly=typeof value==='string'?/^(\d{4})-(\d{2})-(\d{2})$/.exec(value):null;
    const date=dateOnly?new Date(Number(dateOnly[1]),Number(dateOnly[2])-1,Number(dateOnly[3])):new Date(value);
    if(!Number.isFinite(date.getTime()))return '';
    const styles:Record<string,Intl.DateTimeFormatOptions>={
      mediumDate:{year:'numeric',month:'short',day:'numeric'},shortDate:{year:'2-digit',month:'numeric',day:'numeric'},
      longDate:{year:'numeric',month:'long',day:'numeric'},fullDate:{year:'numeric',month:'long',day:'numeric',weekday:'long'},
      shortTime:{hour:'numeric',minute:'2-digit'},mediumTime:{hour:'numeric',minute:'2-digit',second:'2-digit'},
      short:{year:'2-digit',month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'},
      medium:{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit'},
    };
    const key=this.locale()+':'+format+':'+(timezone??'');let formatter=this.dates.get(key);
    try{if(!formatter){formatter=new Intl.DateTimeFormat(this.locale(),{...(styles[format]??styles['mediumDate']),...(timezone?{timeZone:timezone}:{})});this.dates.set(key,formatter);}return formatter.format(date);}catch{return '';}
  }

  private restore(): AppLanguage {
    try{return typeof localStorage !== 'undefined' && localStorage.getItem(this.storageKey) === 'TH' ? 'TH' : 'EN';}catch{return 'EN';}
  }
}
