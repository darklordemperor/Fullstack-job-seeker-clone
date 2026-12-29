import { SystemMessagePipe } from '../../../core/i18n/system-message.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { SessionService } from '../../../core/auth/session.service';
import { ACCOUNT_REPOSITORY } from '../../../core/di/repository.tokens';
import { validNewPassword } from '../../../domain/password.rules';
import { AccountSecurityStore } from './account-security.store';
import { LanguageService } from '../../../core/i18n/language.service';
import { SkeletonComponent } from '../../../shared/ui/skeleton/skeleton.component';

@Component({
  selector:'app-account-security',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  providers:[AccountSecurityStore],imports: [SystemMessagePipe,TranslatePipe,FormsModule,RouterLink,SkeletonComponent],
  template:`
    <main class="shell max-w-2xl py-8">
      <h1 class="text-3xl font-bold">{{ (heading() | t) }}</h1>
      @if(store.error()){<p role="alert" class="mt-5 rounded bg-red-50 p-4 text-red-800">{{ (store.error() | systemMessage) }} @if(mode==='security'){<button class="underline" (click)="store.load()">{{ language.text('Retry','ลองใหม่') }}</button>}</p>}
      @if(store.notice()){<p role="status" class="mt-5 rounded bg-emerald-50 p-4 text-emerald-900">{{ (store.notice() | t) }}</p>}
      @if(store.completed()){
        <a routerLink="/auth/login" class="mt-5 inline-block font-bold text-blue-800 underline">{{ language.text('Sign in','เข้าสู่ระบบ') }}</a>
        <a routerLink="/account/security" class="ml-4 mt-5 inline-block text-blue-800 underline">{{ language.text('Account security','ความปลอดภัยบัญชี') }}</a>
      }@else{
        @if(mode==='security'){
          @if(store.loading()){
            <p role="status" class="sr-only">{{ language.text('Loading account…','กำลังโหลดบัญชี…') }}</p>
            <section class="card-surface mt-6 p-6 space-y-3">
              <app-skeleton [height]="20" width="36%" />
              <app-skeleton [height]="16" width="58%" />
              <app-skeleton [height]="16" width="28%" />
              <div class="flex gap-3 pt-2">
                <app-skeleton [height]="44" width="160px" rounded="lg" />
                <app-skeleton [height]="44" width="116px" rounded="lg" />
              </div>
            </section>
          }
          @if(store.account();as account){
            <section class="card-surface mt-6 p-6"><h2 class="font-bold">{{ language.text('Email verification','การยืนยันอีเมล') }}</h2><p class="mt-3 break-words">{{ account.email }}</p>
              <p class="mt-3">{{ account.verified?language.text('Verified','ยืนยันแล้ว'):language.text('Not verified yet','ยังไม่ยืนยัน') }}</p>
              @if(!account.verified){
                <p class="mt-3 text-sm text-slate-600">{{ language.text('Delivery status: ','สถานะการส่ง: ') }}{{ delivery(account.deliveryState) }}</p>
                <button type="button" class="mt-4 min-h-11 rounded border px-4 py-2" [disabled]="store.busy()" (click)="store.resend()">{{ language.text('Send verification email','ส่งอีเมลยืนยัน') }}</button>
              }
              <button type="button" class="ml-3 mt-4 min-h-11 px-3 underline" [disabled]="store.loading()" (click)="store.load()">{{ language.text('Refresh status','ตรวจสอบสถานะ') }}</button>
            </section>
          }
        }
        @if(mode==='verify'){
          <p class="mt-5 text-slate-600">{{ language.text('Confirm your email using the link you received.','ยืนยันอีเมลด้วยลิงก์ที่ได้รับ') }}</p>
          <button class="mt-6 min-h-11 rounded bg-blue-800 px-5 py-3 font-bold text-white" [disabled]="store.busy()||!token" (click)="store.verify(token)">{{ language.text('Verify email','ยืนยันอีเมล') }}</button>
          @if(!token){<p role="alert" class="mt-4">{{ language.text('This link is incomplete. Request a new email from Account security.','ลิงก์ไม่สมบูรณ์ กรุณาขออีเมลใหม่ในหน้าความปลอดภัยบัญชี') }}</p>}
          <a routerLink="/account/security" class="ml-4 underline">{{ language.text('Request a new link','ขอลิงก์ใหม่') }}</a>
        }@else{
          <form #form="ngForm" class="card-surface mt-6 grid gap-5 p-6" (ngSubmit)="submit()">
            @if(mode==='forgot'){
              <label class="grid gap-2 font-semibold">{{ language.text('Sign-in email','อีเมลเข้าสู่ระบบ') }}<input name="email" type="email" required email maxlength="320" autocomplete="email" class="h-11 min-w-0 rounded border px-3" [(ngModel)]="email"></label>
            }@else{
              @if(mode==='security'){<label class="grid gap-2 font-semibold">{{ language.text('Current password','รหัสผ่านปัจจุบัน') }}<input name="current" type="password" required autocomplete="current-password" class="h-11 min-w-0 rounded border px-3" [(ngModel)]="current"></label>}
              <label class="grid gap-2 font-semibold">{{ language.text('New password','รหัสผ่านใหม่') }}<input name="password" type="password" required minlength="8" maxlength="100" autocomplete="new-password" class="h-11 min-w-0 rounded border px-3" [(ngModel)]="password"></label>
              <label class="grid gap-2 font-semibold">{{ language.text('Confirm new password','ยืนยันรหัสผ่านใหม่') }}<input name="confirm" type="password" required autocomplete="new-password" class="h-11 min-w-0 rounded border px-3" [(ngModel)]="confirm"></label>
              @if(confirm&&password!==confirm){<p role="alert" class="text-red-800">{{ language.text('Passwords do not match.','รหัสผ่านไม่ตรงกัน') }}</p>}
              @if(password&&!validPassword(password)){<p role="alert" class="text-red-800">{{ language.text('Use at least 8 characters and at most 72 UTF-8 bytes. Thai letters usually use 3 bytes.','ใช้รหัสผ่านอย่างน้อย 8 ตัวอักษร และไม่เกิน 72 ไบต์ UTF-8 โดยอักษรไทยทั่วไปใช้ 3 ไบต์') }}</p>}
              @if(mode==='reset'&&!token){<p role="alert">{{ language.text('This link is incomplete. Request a new recovery email.','ลิงก์ไม่สมบูรณ์ กรุณาขออีเมลกู้คืนใหม่') }}</p>}
            }
            <button type="submit" class="min-h-11 rounded bg-blue-800 px-5 py-3 font-bold text-white disabled:opacity-50" [disabled]="form.invalid||store.busy()||(mode!=='forgot'&&password!==confirm)||(mode==='reset'&&!token)">{{ store.busy()?language.text('Working…','กำลังดำเนินการ…'):mode==='forgot'?language.text('Send recovery email','ส่งอีเมลกู้คืน'):language.text('Save new password','บันทึกรหัสผ่านใหม่') }}</button>
          </form>
          @if(mode==='security'){
            <section class="card-surface mt-6 p-6">
              <h2 class="font-bold">{{ language.text('Active sessions', 'เซสชันที่เข้าสู่ระบบอยู่') }}</h2>
              <p class="mt-2 text-sm text-slate-600">{{ language.text('Sign out from all browsers and devices immediately. You will need to sign in again.', 'ออกจากระบบจากทุกเบราว์เซอร์และอุปกรณ์ทันที คุณจะต้องเข้าสู่ระบบใหม่อีกครั้ง') }}</p>
              <button type="button" class="mt-4 min-h-11 rounded border border-red-300 bg-red-50 px-5 py-2.5 text-sm font-bold text-red-800 hover:bg-red-100 disabled:opacity-50" [disabled]="store.busy()" (click)="store.revokeAllSessions()">
                {{ language.text('Sign out all devices', 'ออกจากระบบทุกอุปกรณ์') }}
              </button>
            </section>
            @if(isJobSeeker()){
              <section class="card-surface mt-6 p-6">
                <h2 class="font-bold">{{ language.text('Personal data export', 'ส่งออกข้อมูลส่วนตัว') }}</h2>
                <p class="mt-2 text-sm text-slate-600">{{ language.text('Download a JSON copy of your profile, portfolio links, applications, and saved jobs.', 'ดาวน์โหลดสำเนาโปรไฟล์ ลิงก์ผลงาน ใบสมัคร และงานที่บันทึกไว้ในรูปแบบ JSON') }}</p>
                <button type="button" class="mt-4 min-h-11 rounded border border-blue-300 bg-blue-50 px-5 py-2.5 text-sm font-bold text-blue-900 hover:bg-blue-100 disabled:opacity-50" [disabled]="exporting()" (click)="downloadData()">
                  {{ exporting() ? language.text('Preparing…', 'กำลังเตรียมไฟล์…') : language.text('Download my data (JSON)', 'ดาวน์โหลดข้อมูลของฉัน (JSON)') }}
                </button>
              </section>
            }
          }
        }
      }
    </main>`,
})
export class AccountSecurityComponent implements OnInit {
  protected readonly store=inject(AccountSecurityStore);
  protected readonly language=inject(LanguageService);
  private readonly session = inject(SessionService, { optional: true });
  private readonly accountRepo = inject(ACCOUNT_REPOSITORY, { optional: true });
  protected readonly exporting = signal(false);
  protected isJobSeeker(): boolean { return typeof this.session?.current === 'function' && this.session.current()?.user?.role === 'ROLE_JOB_SEEKER'; }
  private readonly route=inject(ActivatedRoute);
  protected readonly mode=this.route.snapshot.data['mode'] as 'security'|'verify'|'forgot'|'reset';
  protected readonly token=new URLSearchParams(this.route.snapshot.fragment??'').get('token')??'';
  protected email=''; protected current=''; protected password=''; protected confirm='';
  protected readonly validPassword=validNewPassword;
  ngOnInit():void{if(this.mode==='security')void this.store.load();}
  protected heading():string{
    return this.mode==='security'?this.language.text('Account security','ความปลอดภัยบัญชี'):this.mode==='verify'?this.language.text('Verify email','ยืนยันอีเมล'):this.mode==='forgot'?this.language.text('Forgot password','ลืมรหัสผ่าน'):this.language.text('Reset password','ตั้งรหัสผ่านใหม่');
  }
  protected delivery(state:string|null):string{
    switch(state){case 'SENT':return this.language.text('Sent','ส่งแล้ว');case 'FAILED':return this.language.text('Delivery failed. Request a new email.','ส่งไม่สำเร็จ กรุณาขออีเมลใหม่');case 'SENDING':return this.language.text('Sending','กำลังส่ง');case 'QUEUED':return this.language.text('Queued','รอส่ง');default:return this.language.text('No request yet','ยังไม่มีคำขอ');}
  }
  protected async submit():Promise<void>{
    if(this.mode==='forgot'){await this.store.requestReset(this.email.trim());return;}
    if(this.password!==this.confirm||!validNewPassword(this.password))return;
    const success=this.mode==='security'?await this.store.change(this.current,this.password):await this.store.reset(this.token,this.password);
    if(success){this.current='';this.password='';this.confirm='';}
  }
  protected async downloadData(): Promise<void> {
    if (!this.accountRepo?.exportMyData || this.exporting()) return;
    this.exporting.set(true);
    try {
      const blob = await firstValueFrom(this.accountRepo.exportMyData());
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'my-jobsdb-data.json';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      this.exporting.set(false);
    }
  }
}
