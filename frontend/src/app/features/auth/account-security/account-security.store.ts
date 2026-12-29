import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom, Observable } from 'rxjs';
import { ACCOUNT_REPOSITORY } from '../../../core/di/repository.tokens';
import { SessionService } from '../../../core/auth/session.service';
import { LanguageService } from '../../../core/i18n/language.service';
import type { AccountStatus } from '../../../domain/account.model';

export const AccountSecurityStore = signalStore(
  withState({ account: null as AccountStatus | null, loading: false, busy: false, error: '', notice: '', completed: false }),
  withMethods((store, repo = inject(ACCOUNT_REPOSITORY), session = inject(SessionService), language = inject(LanguageService)) => {
    let destroyed = false, version = 0;
    const message = (error: unknown) => {
      const value = error as { error?: { message?: string }; message?: string };
      return value?.error?.message ?? value?.message ?? language.text('Unable to complete this request. Please retry.', 'ทำรายการไม่สำเร็จ กรุณาลองใหม่');
    };
    async function load(): Promise<void> {
      const current=++version; patchState(store,{loading:true,error:''});
      try { const account=await firstValueFrom(repo.status()); if(!destroyed&&version===current)patchState(store,{account}); }
      catch(error){if(!destroyed&&version===current)patchState(store,{error:message(error)});}
      finally{if(!destroyed&&version===current)patchState(store,{loading:false});}
    }
    async function perform(action:()=>Observable<unknown>,notice:string,completed=false,clearSession=false):Promise<boolean>{
      if(store.busy())return false;
      patchState(store,{busy:true,error:'',notice:''});
      try{await firstValueFrom(action());if(destroyed)return false;if(clearSession)session.clear();patchState(store,{notice,completed});return true;}
      catch(error){if(!destroyed)patchState(store,{error:message(error)});return false;}
      finally{if(!destroyed)patchState(store,{busy:false});}
    }
    return {
      load,
      async resend():Promise<void>{
        if(await perform(()=>repo.resend(),language.text('Request processed. Check delivery status below. Requests are limited to once a minute.','รับคำขอแล้ว ตรวจสอบสถานะการส่งด้านล่าง ส่งคำขอได้ไม่เกินนาทีละครั้ง')))await load();
      },
      requestReset(email:string){return perform(()=>repo.requestReset(email),language.text('If this account is eligible, a recovery email will be sent.','หากบัญชีนี้สามารถกู้คืนได้ ระบบจะส่งอีเมลให้'));},
      verify(token:string){return perform(()=>repo.verify(token),language.text('Email verified. You can return to your account.','ยืนยันอีเมลแล้ว สามารถกลับไปใช้งานบัญชีได้'),true);},
      reset(token:string,password:string){return perform(()=>repo.reset(token,password),language.text('Password reset. Sign in with your new password.','ตั้งรหัสผ่านใหม่แล้ว กรุณาเข้าสู่ระบบอีกครั้ง'),true,true);},
      change(current:string,password:string){return perform(()=>repo.change(current,password),language.text('Password changed. All previous sessions have been revoked. Sign in again.','เปลี่ยนรหัสผ่านแล้ว ออกจากระบบทุกอุปกรณ์ กรุณาเข้าสู่ระบบอีกครั้ง'),true,true);},
      revokeAllSessions(){if(!repo.revokeAllSessions)return Promise.resolve(false);return perform(()=>repo.revokeAllSessions!(),language.text('All sessions have been signed out. Please sign in again.','ออกจากระบบทุกอุปกรณ์เรียบร้อยแล้ว กรุณาเข้าสู่ระบบอีกครั้ง'),true,true);},
      dispose(){destroyed=true;++version;},
    };
  }),withHooks({onDestroy(store){store.dispose();}}),
);
