import { TestBed } from '@angular/core/testing';
import { LanguageService } from './language.service';

describe('Application language preferences',()=>{
  afterEach(()=>{vi.restoreAllMocks();localStorage.removeItem('jobsdb-language');});
  it('falls back to English when browser preference storage cannot be read',()=>{
    vi.spyOn(Storage.prototype,'getItem').mockImplementation(()=>{throw new Error('blocked');});
    expect(()=>TestBed.inject(LanguageService)).not.toThrow();expect(TestBed.inject(LanguageService).current()).toBe('EN');
  });
  it('relocalizes an existing bilingual notice after switching languages',()=>{
    const language=TestBed.inject(LanguageService);language.set('TH');
    const notice=language.text('Message sent.','ส่งข้อความแล้ว');
    language.set('EN');expect(language.translate(notice)).toBe('Message sent.');
  });
  it('keeps unknown content and uses locale-aware Buddhist and Gregorian dates',()=>{
    const language=TestBed.inject(LanguageService);language.set('TH');
    expect(language.translate('A candidate wrote this')).toBe('A candidate wrote this');
    expect(language.date('2026-12-01')).toContain('2569');
    expect(language.number(12345.67,'1.2-2')).toBe('12,345.67');
    language.set('EN');expect(language.date('2026-12-01')).toContain('2026');
    expect(language.date('invalid')).toBe('');expect(language.number(null)).toBe('');
  });
});
