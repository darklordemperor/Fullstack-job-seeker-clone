import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { ACCOUNT_REPOSITORY } from '../../../core/di/repository.tokens';
import { SessionService } from '../../../core/auth/session.service';
import { LanguageService } from '../../../core/i18n/language.service';
import { AccountSecurityComponent } from './account-security.component';

describe('Account security screens',()=>{
  beforeEach(()=>localStorage.clear());
  afterEach(()=>localStorage.removeItem('jobsdb-language'));
  function setup(mode='security',fragment='token='+'a'.repeat(43)){
    const repo={status:vi.fn(()=>of({email:'person@example.com',verified:false,deliveryState:'QUEUED'})),resend:vi.fn(()=>of({queued:true})),verify:vi.fn(()=>of(undefined)),requestReset:vi.fn(()=>of(undefined)),reset:vi.fn(()=>of(undefined)),change:vi.fn(()=>of(undefined))};
    const session={clear:vi.fn()};
    TestBed.configureTestingModule({providers:[provideRouter([]),{provide:ActivatedRoute,useValue:{snapshot:{data:{mode},fragment}}},{provide:ACCOUNT_REPOSITORY,useValue:repo},{provide:SessionService,useValue:session}]});
    const fixture=TestBed.createComponent(AccountSecurityComponent);return{fixture,component:fixture.componentInstance,repo,session};
  }
  it('loads status and resends verification without exposing the token',async()=>{
    const{fixture,repo}=setup();fixture.detectChanges();await fixture.whenStable();fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Queued');
    const button=Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).find(b=>b.textContent?.includes('Send verification'))!;
    button.click();await fixture.whenStable();fixture.detectChanges();
    expect(repo.resend).toHaveBeenCalledOnce();expect(repo.status).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.textContent).not.toContain('a'.repeat(43));
  });
  it('requires a deliberate verification action and displays expired-link errors',async()=>{
    const{fixture,component,repo}=setup('verify');fixture.detectChanges();
    expect(repo.verify).not.toHaveBeenCalled();
    repo.verify.mockReturnValueOnce(throwError(()=>({error:{message:'Invalid or expired link'}})));
    await component['store'].verify(component['token']);fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Invalid or expired');
    await component['store'].verify(component['token']);fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Email verified');
  });
  it('guards repeated recovery requests while pending and keeps a generic result',async()=>{
    const{fixture,component,repo}=setup('forgot');const pending=new Subject<undefined>();repo.requestReset.mockReturnValue(pending);
    component['email']='person@example.com';const first=component['submit']();await component['submit']();
    expect(repo.requestReset).toHaveBeenCalledOnce();pending.next(undefined);pending.complete();await first;fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('If this account is eligible');
  });
  it.each(['reset','security'])('validates confirmation and clears the session after %s',async(mode)=>{
    const{fixture,component,repo,session}=setup(mode);component['password']='NewPassword123!';component['confirm']='different';component['current']='OriginalPassword123!';
    await component['submit']();expect(repo.reset).not.toHaveBeenCalled();expect(repo.change).not.toHaveBeenCalled();
    component['confirm']=component['password'];await component['submit']();fixture.detectChanges();
    expect(mode==='reset'?repo.reset:repo.change).toHaveBeenCalledOnce();expect(session.clear).toHaveBeenCalledOnce();expect(component['password']).toBe('');
  });
  it('preserves the password form after server failure',async()=>{
    const{component,repo,session}=setup();repo.change.mockReturnValueOnce(throwError(()=>new Error('Current password is incorrect')));
    component['password']='Replacement123!';component['confirm']=component['password'];component['current']='wrong';await component['submit']();
    expect(component['password']).toBe('Replacement123!');expect(session.clear).not.toHaveBeenCalled();
  });
  it('shows a recoverable load error and Thai copy',async()=>{
    const{fixture,repo}=setup();repo.status.mockReturnValueOnce(throwError(()=>new Error('Offline')));TestBed.inject(LanguageService).set('TH');
    fixture.detectChanges();await fixture.whenStable();fixture.detectChanges();expect(fixture.nativeElement.textContent).toContain('ความปลอดภัยบัญชี');expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('ออฟไลน์');
    await fixture.componentInstance['store'].load();fixture.detectChanges();expect(fixture.nativeElement.textContent).toContain('รอส่ง');
  });
});
