import { SalaryRangePipe } from './salary-range.pipe';
import { TestBed } from '@angular/core/testing';
import { LanguageService } from '../../core/i18n/language.service';

describe('SalaryRangePipe', () => {
  it('formats a complete salary range with currency', () => {
    TestBed.inject(LanguageService).current.set('EN');
    const pipe = TestBed.runInInjectionContext(()=>new SalaryRangePipe());

    expect(pipe.transform({ min: 35000, max: 50000, currency: 'THB' })).toBe('THB 35,000 - 50,000');
  });
});
