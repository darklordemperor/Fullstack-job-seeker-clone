import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LanguageService } from './language.service';
import { TranslatePipe } from './translate.pipe';
import { LocaleDatePipe } from './locale-date.pipe';
import { LocaleNumberPipe } from './locale-number.pipe';
import { SystemMessagePipe } from './system-message.pipe';
import { NotificationTextPipe } from './notification-text.pipe';
import { InboxNotification } from '../../domain/notification.model';
import { SalaryRangePipe } from '../../shared/pipes/salary-range.pipe';
import { TimeAgoPipe } from '../../shared/pipes/time-ago.pipe';
import { TH_TEXT } from './th.catalog';
import { BILINGUAL_TEXT } from './bilingual.catalog';

@Component({imports:[TranslatePipe,LocaleDatePipe,LocaleNumberPipe,SystemMessagePipe],template:`<label>{{'Email'|t}}<input [value]="draft"></label><p>{{'SUBMITTED'|t}}</p><time>{{date|localDate}}</time><span>{{12345.67|localNumber:'1.2-2'}}</span><p role="alert">{{error|systemMessage}}</p><article>{{draft}}</article>`})
class LocaleHost {draft='English นายจ้าง <script>safe text</script>';date='2026-12-01';error='Unrecognized server diagnostic';}

describe('Thai localization boundaries',()=>{
  afterEach(()=>{vi.restoreAllMocks();localStorage.removeItem('jobsdb-language');});
  it('switches rendered labels, status, dates and errors without altering a form or user content',()=>{
    const fixture=TestBed.createComponent(LocaleHost),language=TestBed.inject(LanguageService);language.set('EN');fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('SUBMITTED');expect(fixture.nativeElement.textContent).toContain('2026');
    language.set('TH');fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('ส่งใบสมัครแล้ว');expect(fixture.nativeElement.textContent).toContain('2569');
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toBe('ดำเนินการไม่สำเร็จ กรุณาตรวจข้อมูลและลองใหม่');
    expect(fixture.nativeElement.querySelector('input').value).toBe(fixture.componentInstance.draft);
    expect(fixture.nativeElement.querySelector('article').textContent).toBe(fixture.componentInstance.draft);
    expect(fixture.nativeElement.querySelector('script')).toBeNull();
    language.set('EN');fixture.detectChanges();expect(fixture.nativeElement.textContent).toContain('Email');expect(fixture.nativeElement.textContent).toContain('2026');
  });
  it('preserves a chosen language when saving preferences is blocked and restores only supported values',()=>{
    localStorage.setItem('jobsdb-language','unsupported');const language=TestBed.inject(LanguageService);expect(language.current()).toBe('EN');
    vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw Error('blocked');});
    expect(()=>language.set('TH')).not.toThrow();expect(language.current()).toBe('TH');
  });
  it('uses defined numeric precision, dates, timezones and empty fallbacks',()=>{
    const language=TestBed.inject(LanguageService);language.set('EN');
    expect(language.number(4.126,'1.1-1')).toBe('4.1');expect(language.number('bad')).toBe('bad');
    expect(language.number(undefined)).toBe('');expect(language.date(null)).toBe('');
    expect(language.date('2026-12-01T00:00:00Z','shortTime','UTC')).toContain('12:00');
    expect(language.date('2026-12-01','mediumDate','Invalid/Timezone')).toBe('');
    expect(language.date('2026-12-01','unknown')).toContain('2026');
    language.set('TH');expect(language.date('2026-12-01','longDate')).toContain('ธันวาคม');
    expect(language.translate(null)).toBe('');expect(language.translate(1234)).toBe('1,234');expect(language.message('')).toBe('');
  });
  it('localizes salary and elapsed dates while preserving currency codes',()=>{
    const language=TestBed.inject(LanguageService),salary=TestBed.runInInjectionContext(()=>new SalaryRangePipe()),ago=TestBed.runInInjectionContext(()=>new TimeAgoPipe());
    language.set('TH');expect(salary.transform(null)).toBe('ไม่ระบุเงินเดือน');expect(salary.transform({max:50000,currency:'USD'})).toBe('ไม่เกิน USD 50,000');
    expect(salary.transform({min:10000,currency:'THB'})).toBe('THB 10,000+');expect(salary.transform({currency:''})).toBe('ไม่ระบุเงินเดือน');
    vi.spyOn(Date,'now').mockReturnValue(Date.parse('2026-12-01T00:00:00Z'));
    expect(ago.transform('2026-12-01T00:00:00Z')).toBe('วันนี้');expect(ago.transform('2026-11-30T00:00:00Z')).toBe('1 วันที่แล้ว');expect(ago.transform('2026-11-28T00:00:00Z')).toBe('3 วันที่แล้ว');expect(ago.transform('invalid')).toBe('');expect(ago.transform(null)).toBe('');
    language.set('EN');expect(ago.transform('2026-11-28T00:00:00Z')).toBe('3 days ago');
  });
  it('preserves job names inside known notification formats and never exposes guessed legacy company names',()=>{
    const language=TestBed.inject(LanguageService),pipe=TestBed.runInInjectionContext(()=>new NotificationTextPipe());language.set('TH');
    const item={kind:'APPLICATION_STATUS',title:'Application update',message:'Your application for Save is now HIRED. is now REVIEWING.'} as InboxNotification;
    expect(pipe.transform(item)).toBe('ใบสมัครตำแหน่ง Save is now HIRED. เปลี่ยนเป็น กำลังพิจารณา');
    expect(pipe.transform({...item,kind:'NEW_APPLICATION',message:'A candidate applied for English งาน Save.'})).toBe('มีผู้สมัครตำแหน่ง English งาน Save');
    expect(pipe.transform({...item,kind:'JOB_MATCH',message:'A new job matches your saved searches: Save.'})).toBe('งานใหม่ที่ตรงกับการค้นหาของคุณ: Save');
    expect(pipe.transform({...item,message:'A candidate withdrew their application for Save.'})).toContain('Save');
    expect(pipe.transform({...item,kind:'COMPANY_JOB',message:'Name published: with delimiter published: Job.'})).toContain('บริษัทที่คุณติดตาม');
    expect(pipe.transform({...item,kind:'APPLICATION_MESSAGE',message:'Open your application conversation to read the new message.'})).toBe('เปิดการสนทนาของใบสมัครเพื่ออ่านข้อความใหม่');
    expect(pipe.transform(item,'title')).toBe('การอัปเดตใบสมัคร');
    expect(pipe.transform({...item,title:'Unknown future event'},'title')).toBe('การแจ้งเตือน');
    expect(pipe.transform({...item,message:'Unrecognized historical format'})).toBe('เปิดรายละเอียดเพื่อดูข้อมูลล่าสุด');
    language.set('EN');expect(pipe.transform(item)).toBe(item.message);
  });
  it('keeps both catalogs complete and unambiguous across files',()=>{
    for(const [key,value]of Object.entries({...TH_TEXT,...BILINGUAL_TEXT})){expect(value.trim(),key).not.toBe('');expect(/[\u0E00-\u0E7F]/.test(value),key).toBe(true);}
    expect(Object.keys(BILINGUAL_TEXT).filter(key=>key in TH_TEXT)).toEqual([]);
  });
});
