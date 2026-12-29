import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { MESSAGING_REPOSITORY } from '../../core/di/repository.tokens';
import { LanguageService } from '../../core/i18n/language.service';
import { pendingMessage, removePendingMessage, savePendingMessage } from '../../core/messaging/pending-message.storage';
import { Conversation, MessageThread, PendingMessage } from '../../domain/messaging.model';
import { prepareMessage } from '../../domain/message.rules';

const initial={user:'',employer:false,threads:[] as MessageThread[],inboxPage:0,inboxPages:1,unread:0,inboxLoading:false,inboxError:'',application:'',conversation:null as Conversation|null,conversationLoading:false,conversationError:'',draft:'',pending:null as PendingMessage|null,pendingStored:false,sending:false,reading:false,actionError:'',notice:'',discardConfirm:false};
export const MessagesStore=signalStore(
  withState(initial),
  withMethods((store,repo=inject(MESSAGING_REPOSITORY),language=inject(LanguageService))=>{
    let epoch=0,inboxVersion=0,conversationVersion=0,readVersion=0,disposed=false;
    const inbox=async(page=0):Promise<void>=>{
      if(!store.user())return;
      const session=epoch,current=++inboxVersion;patchState(store,{threads:[],inboxPage:page,inboxPages:1,inboxLoading:true,inboxError:''});
      try{let result=await firstValueFrom(repo.inbox(store.employer(),page));if(disposed||session!==epoch||current!==inboxVersion)return;
        if(page>0&&!result.threads.content.length)result=await firstValueFrom(repo.inbox(store.employer(),Math.max(0,result.threads.totalPages-1)));
        if(!disposed&&session===epoch&&current===inboxVersion)patchState(store,{threads:result.threads.content,inboxPage:result.threads.page,inboxPages:result.threads.totalPages,unread:result.unreadCount});
      }catch{if(!disposed&&session===epoch&&current===inboxVersion)patchState(store,{inboxError:language.text('Unable to load conversations. Please retry.','โหลดรายการสนทนาไม่สำเร็จ กรุณาลองใหม่')});}
      finally{if(!disposed&&session===epoch&&current===inboxVersion)patchState(store,{inboxLoading:false});}
    };
    const open=async(application:string,page=0):Promise<void>=>{
      if(!store.user())return;
      const changed=store.application()!==application,session=epoch,current=++conversationVersion;
      if(changed)++readVersion;
      const pending=changed?pendingMessage(store.user(),application):store.pending();
      patchState(store,{application,conversation:null,conversationLoading:true,conversationError:'',...(changed?{pending,pendingStored:!!pending,draft:pending?.body??'',sending:false,reading:false,notice:'',actionError:'',discardConfirm:false}:{})});
      if(!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(application)){patchState(store,{conversationLoading:false,conversationError:language.text('Invalid application link.','ลิงก์ใบสมัครไม่ถูกต้อง')});return;}
      try{let result=await firstValueFrom(repo.conversation(store.employer(),application,page));if(disposed||session!==epoch||current!==conversationVersion)return;
        if(page>0&&!result.messages.content.length)result=await firstValueFrom(repo.conversation(store.employer(),application,Math.max(0,result.messages.totalPages-1)));
        if(!disposed&&session===epoch&&current===conversationVersion)patchState(store,{conversation:result});
      }catch(error){if(!disposed&&session===epoch&&current===conversationVersion)patchState(store,{conversationError:(error as {status?:number})?.status===404?language.text('Conversation is unavailable or belongs to another participant.','ไม่มีการสนทนานี้ หรือคุณไม่ใช่คู่สนทนา'):language.text('Unable to load messages. Please retry.','โหลดข้อความไม่สำเร็จ กรุณาลองใหม่')});}
      finally{if(!disposed&&session===epoch&&current===conversationVersion)patchState(store,{conversationLoading:false});}
    };
    return {
      configure(user:string,employer:boolean):void{if(user===store.user()&&employer===store.employer())return;++epoch;++inboxVersion;++conversationVersion;++readVersion;patchState(store,{...initial,user,employer});},
      inbox,open,
      edit(value:string):void{if(!store.pending()&&!store.sending())patchState(store,{draft:value,actionError:'',notice:''});},
      close():void{++conversationVersion;++readVersion;patchState(store,{application:'',conversation:null,conversationLoading:false,conversationError:'',pending:null,pendingStored:false,draft:'',sending:false,reading:false,actionError:'',notice:'',discardConfirm:false});},
      async send():Promise<void>{
        if(store.sending()||store.conversationLoading()||!store.conversation())return;
        let message=store.pending();
        if(!message){
          if(!store.conversation()!.thread.canSend)return;
          try{message={id:crypto.randomUUID(),body:prepareMessage(store.draft())};}catch{patchState(store,{actionError:language.text('Enter 1 to 2000 characters without unsupported controls.','กรอกข้อความ 1 ถึง 2000 ตัวอักษร โดยไม่มีอักขระควบคุมที่ไม่รองรับ')});return;}
          const stored=savePendingMessage(store.user(),store.application(),message);patchState(store,{pending:message,pendingStored:stored,draft:message.body});
        }
        const session=epoch,application=store.application(),user=store.user(),employer=store.employer(),key=message.id;
        patchState(store,{sending:true,actionError:'',notice:'',discardConfirm:false});
        try{
          await firstValueFrom(repo.send(employer,application,message));
          if(disposed||session!==epoch)return;
          if(pendingMessage(user,application)?.id===key)removePendingMessage(user,application);
          if(store.application()===application&&store.pending()?.id===key){patchState(store,{pending:null,pendingStored:false,draft:'',notice:language.text('Message sent.','ส่งข้อความแล้ว')});await Promise.all([open(application),inbox(store.inboxPage())]);}
        }catch(error){if(!disposed&&session===epoch&&store.application()===application&&store.pending()?.id===key)patchState(store,{actionError:(error as {status?:number})?.status===409?language.text('Conversation changed or this retry key conflicts. Refresh messages before retrying or discarding the draft.','การสนทนาเปลี่ยนสถานะหรือรหัสส่งซ้ำขัดแย้ง กรุณาโหลดข้อความใหม่ก่อนลองซ้ำหรือทิ้ง draft'):language.text('Delivery is unconfirmed. Retry uses the same message ID and text.','ยังยืนยันการส่งไม่ได้ การลองซ้ำจะใช้รหัสและข้อความเดิม')});}
        finally{if(!disposed&&session===epoch&&store.application()===application&&(!store.pending()||store.pending()?.id===key))patchState(store,{sending:false});}
      },
      async markDisplayedRead():Promise<void>{
        const conversation=store.conversation();if(!conversation||store.reading()||store.conversationLoading()||!conversation.messages.content.length)return;
        const session=epoch,application=store.application(),current=conversationVersion,read=++readVersion,through=Math.max(...conversation.messages.content.map(message=>message.sequence));
        patchState(store,{reading:true,actionError:'',notice:''});
        try{const updated=await firstValueFrom(repo.read(store.employer(),application,through));if(!disposed&&session===epoch&&current===conversationVersion){patchState(store,{conversation:updated,notice:language.text('Displayed messages marked read.','ทำเครื่องหมายอ่านข้อความที่แสดงแล้ว')});await inbox(store.inboxPage());}}
        catch{if(!disposed&&session===epoch&&current===conversationVersion)patchState(store,{actionError:language.text('Unable to mark messages read. Please retry.','ทำเครื่องหมายว่าอ่านแล้วไม่สำเร็จ กรุณาลองใหม่')});}
        finally{if(!disposed&&session===epoch&&read===readVersion)patchState(store,{reading:false});}
      },
      askDiscard():void{if(!store.sending())patchState(store,{discardConfirm:true});},
      cancelDiscard():void{patchState(store,{discardConfirm:false});},
      discard():void{if(store.sending()||!store.discardConfirm())return;removePendingMessage(store.user(),store.application());patchState(store,{pending:null,pendingStored:false,draft:'',actionError:'',discardConfirm:false,notice:language.text('Retry draft cleared. Delivered messages are unchanged.','ล้าง draft สำหรับลองส่งซ้ำแล้ว ข้อความที่ส่งสำเร็จยังคงอยู่')});},
      dispose():void{disposed=true;++epoch;++inboxVersion;++conversationVersion;++readVersion;},
    };
  }),withHooks({onDestroy(store){store.dispose();}}),
);
