import { inject } from '@angular/core';
import { patchState,signalStore,withHooks,withMethods,withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { COMPANY_REPOSITORY } from '../../core/di/repository.tokens';
import { LanguageService } from '../../core/i18n/language.service';
import { PublicCompany,CompanyFollow } from '../../domain/company.model';
import { Job } from '../../domain/job.model';

export const CompanyStore=signalStore(
  withState({id:'',profile:null as PublicCompany|null,jobs:[] as Job[],follow:null as CompanyFollow|null,
    loading:false,error:'',jobsError:'',followError:'',busy:false,notice:'',actionError:'',page:0,totalPages:1,totalJobs:0}),
  withMethods((store,repo=inject(COMPANY_REPOSITORY),language=inject(LanguageService))=>{
    let version=0,disposed=false;
    return {
      async load(id:string,page:number,canFollow:boolean):Promise<void>{
        const current=++version;patchState(store,{id,profile:null,jobs:[],follow:null,loading:true,error:'',jobsError:'',followError:'',notice:'',actionError:'',busy:false,page,totalPages:1,totalJobs:0});
        const [profile,jobs,follow]=await Promise.allSettled([firstValueFrom(repo.profile(id)),firstValueFrom(repo.jobs(id,page)),canFollow?firstValueFrom(repo.state(id)):Promise.resolve(null)] as const);
        if(disposed||current!==version)return;
        if(profile.status==='fulfilled')patchState(store,{profile:profile.value});
        else patchState(store,{error:(profile.reason as {status?:number})?.status===404?language.text('Company is unavailable.','บริษัทนี้ไม่พร้อมแสดงข้อมูล'):language.text('Unable to load this company.','โหลดข้อมูลบริษัทไม่สำเร็จ')});
        if(jobs.status==='fulfilled')patchState(store,{jobs:jobs.value.content,page:jobs.value.page,totalPages:jobs.value.totalPages,totalJobs:jobs.value.totalElements});
        else patchState(store,{jobsError:language.text('Unable to load company jobs.','โหลดงานของบริษัทไม่สำเร็จ')});
        if(follow.status==='fulfilled')patchState(store,{follow:follow.value});
        else patchState(store,{followError:language.text('Unable to load your follow state. Retry before changing it.','โหลดสถานะการติดตามไม่สำเร็จ กรุณาลองใหม่ก่อนเปลี่ยนแปลง')});
        patchState(store,{loading:false});
      },
      async saveFollow(alertsEnabled:boolean):Promise<void>{
        if(store.busy()||store.loading()||!store.profile()||!store.follow())return;
        const current=version,id=store.id();patchState(store,{busy:true,actionError:'',notice:''});
        try{const follow=await firstValueFrom(repo.follow(id,alertsEnabled));if(!disposed&&current===version)patchState(store,{follow,notice:alertsEnabled?language.text('Following. Alerts cover future new jobs only.','ติดตามแล้ว แจ้งเตือนเฉพาะงานใหม่ในอนาคต'):language.text('Following without job alerts.','ติดตามแล้ว โดยไม่เปิดแจ้งเตือนงาน')});}
        catch{if(!disposed&&current===version)patchState(store,{actionError:language.text('Unable to save your follow choice. Please retry.','บันทึกการติดตามไม่สำเร็จ กรุณาลองใหม่')});}
        finally{if(!disposed&&current===version)patchState(store,{busy:false});}
      },
      async unfollow():Promise<void>{
        if(store.busy()||store.loading()||!store.follow()?.following)return;
        const current=version,id=store.id();patchState(store,{busy:true,actionError:'',notice:''});
        try{await firstValueFrom(repo.unfollow(id));if(!disposed&&current===version)patchState(store,{follow:{following:false,alertsEnabled:false},notice:language.text('Company unfollowed.','เลิกติดตามบริษัทแล้ว')});}
        catch{if(!disposed&&current===version)patchState(store,{actionError:language.text('Unable to unfollow. Please retry.','เลิกติดตามไม่สำเร็จ กรุณาลองใหม่')});}
        finally{if(!disposed&&current===version)patchState(store,{busy:false});}
      },
      dispose(){disposed=true;++version;},
    };
  }),withHooks({onDestroy(store){store.dispose();}}),
);
