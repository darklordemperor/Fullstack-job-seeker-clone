import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { CANDIDATE_DISCOVERY_REPOSITORY } from '../../../core/di/repository.tokens';
import { LanguageService } from '../../../core/i18n/language.service';
import { CandidateFilters, DiscoveredCandidate } from '../../../domain/candidate-discovery.model';

export const CandidatesStore = signalStore(
  withState({filters:{q:'',location:'',skill:''} as CandidateFilters,items:[] as DiscoveredCandidate[],page:0,totalPages:1,total:0,loading:false,error:'',selected:null as DiscoveredCandidate|null,detailLoading:false,detailError:''}),
  withMethods((store,repo=inject(CANDIDATE_DISCOVERY_REPOSITORY),language=inject(LanguageService))=>{
    let version=0,selection=0,disposed=false;
    return {
      async load(filters:CandidateFilters,page=0):Promise<void>{
        const current=++version;++selection;
        patchState(store,{filters,items:[],page,total:0,totalPages:1,loading:true,error:'',selected:null,detailLoading:false,detailError:''});
        if(filters.q.length>150||filters.location.length>180||filters.skill.length>120){patchState(store,{loading:false,error:language.text('A search filter is too long.','ข้อความในตัวกรองยาวเกินกำหนด')});return;}
        try{const result=await firstValueFrom(repo.search(filters,page));if(!disposed&&current===version)patchState(store,{items:result.content,page:result.page,totalPages:result.totalPages,total:result.totalElements});}
        catch{if(!disposed&&current===version)patchState(store,{error:language.text('Unable to search candidates. Please retry.','ค้นหาผู้สมัครไม่สำเร็จ กรุณาลองใหม่')});}
        finally{if(!disposed&&current===version)patchState(store,{loading:false});}
      },
      async view(id:string):Promise<void>{
        if(store.loading())return;
        const current=version,choice=++selection;patchState(store,{selected:null,detailError:'',detailLoading:true});
        try{const candidate=await firstValueFrom(repo.find(id));if(!disposed&&current===version&&choice===selection)patchState(store,{selected:candidate});}
        catch(error){if(!disposed&&current===version&&choice===selection){const unavailable=(error as {status?:number})?.status===404;patchState(store,{items:unavailable?store.items().filter(item=>item.id!==id):store.items(),total:unavailable?Math.max(0,store.total()-1):store.total(),detailError:unavailable?language.text('Candidate is no longer available for discovery. Refresh the results.','ผู้สมัครไม่เปิดให้ค้นพบแล้ว กรุณาโหลดผลค้นหาใหม่'):language.text('Unable to open candidate. Please retry.','เปิดข้อมูลผู้สมัครไม่สำเร็จ กรุณาลองใหม่')});}}
        finally{if(!disposed&&current===version&&choice===selection)patchState(store,{detailLoading:false});}
      },
      close(){++selection;patchState(store,{selected:null,detailLoading:false,detailError:''});},
      dispose(){disposed=true;++version;++selection;},
    };
  }),withHooks({onDestroy(store){store.dispose();}}),
);
