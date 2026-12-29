import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { RECOMMENDATION_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { RecommendedJob } from '../../../domain/recommendation.model';

export const RecommendationsStore=signalStore(
  withState({enabled:null as boolean|null,hasCriteria:false,items:[] as RecommendedJob[],page:0,totalPages:1,total:0,loading:false,error:''}),
  withMethods((store,repo=inject(RECOMMENDATION_REPOSITORY),language=inject(LanguageService))=>{
    let version=0,disposed=false;
    return {
      async load(page=0):Promise<void>{
        const current=++version;patchState(store,{enabled:null,hasCriteria:false,items:[],page,total:0,totalPages:1,loading:true,error:''});
        try{
          let result=await firstValueFrom(repo.recommend(page));
          if(disposed||current!==version)return;
          if(result.enabled&&result.hasCriteria&&page>0&&!result.jobs.content.length)result=await firstValueFrom(repo.recommend(Math.max(0,result.jobs.totalPages-1)));
          if(!disposed&&current===version)patchState(store,{enabled:result.enabled,hasCriteria:result.hasCriteria,items:result.jobs.content,page:result.jobs.page,total:result.jobs.totalElements,totalPages:result.jobs.totalPages});
        }catch{if(!disposed&&current===version)patchState(store,{error:language.text('Unable to load recommended jobs. Please retry.','โหลดงานแนะนำไม่สำเร็จ กรุณาลองใหม่')});}
        finally{if(!disposed&&current===version)patchState(store,{loading:false});}
      },
      dispose(){disposed=true;++version;},
    };
  }),withHooks({onDestroy(store){store.dispose();}}),
);
