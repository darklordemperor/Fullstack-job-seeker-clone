import { SystemMessagePipe } from '../../core/i18n/system-message.pipe';
import { LocaleNumberPipe } from '../../core/i18n/locale-number.pipe';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { LocaleDatePipe } from '../../core/i18n/locale-date.pipe';
import { ChangeDetectionStrategy, Component, computed, effect, inject, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthStore } from '../../core/auth/auth.store';
import { LanguageService } from '../../core/i18n/language.service';
import { PaginationComponent } from '../../shared/ui/pagination/pagination.component';
import { SkeletonComponent } from '../../shared/ui/skeleton/skeleton.component';
import { MessagesStore } from './messages.store';

@Component({
  selector:'app-messages',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  imports: [SystemMessagePipe,LocaleNumberPipe,TranslatePipe,LocaleDatePipe,FormsModule,RouterLink,PaginationComponent,SkeletonComponent],providers:[MessagesStore],
  host:{'(window:focus)':'refresh()'},
  template:`<main class="shell max-w-6xl py-8 sm:py-12">
    <h1 class="text-3xl font-bold">{{ language.text('Application messages','ข้อความเกี่ยวกับใบสมัคร') }}</h1>
    <p class="mt-3 text-sm leading-6 text-slate-600">{{ language.text('Private conversations between the candidate and the job employer. Opening a thread does not mark it read.','การสนทนาส่วนตัวระหว่างผู้สมัครกับนายจ้างของงาน การเปิดอ่านห้องสนทนาจะยังไม่เปลี่ยนสถานะว่าอ่านแล้ว') }}</p>
    <button class="mt-3 min-h-11 text-sm font-semibold text-blue-800 underline" [disabled]="store.sending()||store.reading()" (click)="refresh()">{{ language.text('Refresh conversations','โหลดการสนทนาใหม่') }}</button>
    <div class="mt-5 grid gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <aside class="min-w-0" [attr.aria-label]="language.text('My conversations','การสนทนาของฉัน')">@if(!store.inboxLoading()&&!store.inboxError()){<h2 class="font-bold">{{ language.text('Unread messages','ข้อความที่ยังไม่อ่าน') }}: {{ (store.unread() | localNumber) }}</h2>}@else{<h2 class="font-bold">{{ language.text('Conversations','การสนทนา') }}</h2>}
        @if(store.inboxLoading()){
          <p role="status" class="sr-only">{{ language.text('Loading conversations…','กำลังโหลดการสนทนา…') }}</p>
          <div class="mt-4 grid gap-3">
            @for(row of [1,2,3,4];track row){
              <div class="card-surface p-4 space-y-2">
                <app-skeleton [height]="18" width="76%" />
                <app-skeleton [height]="14" width="54%" />
                <app-skeleton [height]="12" width="42%" />
              </div>
            }
          </div>
        }
        @else if(store.inboxError()){<p role="alert" class="mt-4 text-sm text-red-800">{{ (store.inboxError() | systemMessage) }} <button class="min-h-11 underline" (click)="store.inbox(store.inboxPage())">{{ language.text('Retry inbox','ลองโหลดรายการใหม่') }}</button></p>}
        @else{<div class="mt-4 grid gap-3">@for(thread of store.threads();track thread.applicationId){<a [routerLink]="base()" [queryParams]="{applicationId:thread.applicationId,page:store.inboxPage()||null}" class="card-surface block min-w-0 p-4" [class.border-blue-700]="store.application()===thread.applicationId"><span class="block break-words font-bold">{{ thread.jobTitle }}</span><span class="mt-2 block break-words text-sm">{{ store.employer()?thread.candidateName:thread.companyName }}</span><span class="mt-2 block text-xs text-slate-500">{{ thread.lastMessageAt| localDate:'medium' }}</span>@if(thread.unreadCount){<span class="mt-2 inline-block rounded bg-blue-100 px-2 py-1 text-xs font-bold text-blue-900">{{ (thread.unreadCount | localNumber) }} {{ language.text('unread','ยังไม่อ่าน') }}</span>}</a>}@empty{<p class="card-surface p-5 text-sm leading-6">{{ language.text('No conversations yet. Open an application to start one.','ยังไม่มีการสนทนา เปิดใบสมัครเพื่อเริ่มสนทนา') }}</p>}</div><app-pagination [page]="store.inboxPage()" [totalPages]="store.inboxPages()" (pageChange)="inboxPage($event)" />}
      </aside>
      <section class="card-surface min-w-0 p-5 sm:p-6" [attr.aria-label]="language.text('Application conversation','การสนทนาเกี่ยวกับใบสมัคร')">
        @if(store.conversationLoading()){
          <p role="status" class="sr-only">{{ language.text('Loading messages…','กำลังโหลดข้อความ…') }}</p>
          <div class="space-y-4">
            <div class="space-y-2">
              <app-skeleton [height]="24" width="52%" />
              <app-skeleton [height]="16" width="34%" />
            </div>
            <div class="grid gap-4 pt-4">
              @for(row of [1,2,3];track row){
                <div class="rounded-lg border p-4 space-y-2">
                  <div class="flex justify-between gap-2">
                    <app-skeleton [height]="14" width="28%" />
                    <app-skeleton [height]="14" width="24%" />
                  </div>
                  <app-skeleton [height]="14" width="92%" />
                  <app-skeleton [height]="14" width="68%" />
                </div>
              }
            </div>
            <app-skeleton [height]="96" width="100%" rounded="lg" />
          </div>
        }
        @else if(store.conversationError()){<p role="alert" class="text-red-800">{{ (store.conversationError() | systemMessage) }} <button class="min-h-11 underline" (click)="store.open(store.application())">{{ language.text('Retry messages','ลองโหลดข้อความใหม่') }}</button></p>}
        @else if(store.conversation();as conversation){
          <div class="flex flex-wrap justify-between gap-3"><div class="min-w-0"><h2 class="break-words text-xl font-bold">{{ conversation.thread.jobTitle }}</h2><p class="mt-2 break-words text-sm text-slate-600">{{ store.employer()?conversation.thread.candidateName:conversation.thread.companyName }}</p></div><a [routerLink]="base()" class="inline-flex min-h-11 items-center text-sm text-blue-800 underline">{{ language.text('Close conversation','ปิดการสนทนา') }}</a></div>
          <div class="mt-4 flex flex-wrap gap-4 text-sm"><a routerLink="/jobs" class="inline-flex min-h-11 items-center text-blue-800 underline">{{ language.text('Browse jobs','ค้นหางาน') }}</a><button class="min-h-11 text-blue-800 underline disabled:opacity-50" [disabled]="store.reading()||store.sending()||!conversation.thread.unreadCount||!conversation.messages.content.length" (click)="markRead()">{{ store.reading()?language.text('Saving read state…','กำลังบันทึกสถานะอ่าน…'):language.text('Mark displayed messages read','ทำเครื่องหมายอ่านข้อความที่แสดงแล้ว') }}</button></div>
          <p class="mt-3 text-xs leading-5 text-slate-500">{{ language.text('Page 1 shows the latest messages. Higher pages show older messages; each page is displayed oldest first.','หน้า 1 เป็นข้อความล่าสุด หน้าถัดไปเป็นข้อความเก่า โดยเรียงภายในหน้าให้ข้อความเก่าขึ้นก่อน') }}</p>
          <ol class="mt-5 grid gap-4" [attr.aria-label]="language.text('Messages','ข้อความ')">@for(message of chronological();track message.id){<li class="min-w-0 rounded-lg border p-4" [class.bg-blue-50]="message.sender===ownSender()"><div class="flex flex-wrap justify-between gap-2 text-xs text-slate-600"><strong>{{ message.sender===ownSender()?language.text('You','คุณ'):message.sender==='EMPLOYER'?conversation.thread.companyName:conversation.thread.candidateName }}</strong><time [attr.datetime]="message.createdAt">{{ message.createdAt| localDate:'medium' }}</time></div><p class="mt-3 whitespace-pre-wrap break-words text-sm leading-7">{{ message.body }}</p>@if(message.sender!==ownSender()&&message.sequence>conversation.thread.readThroughSequence){<span class="mt-2 inline-block rounded bg-blue-100 px-2 py-1 text-xs font-bold text-blue-900">{{ language.text('Unread','ยังไม่อ่าน') }}</span>}</li>}@empty{<li class="rounded border border-dashed p-6 text-sm text-slate-600">{{ language.text('No messages yet.','ยังไม่มีข้อความ') }}</li>}</ol>
          <app-pagination [page]="conversation.messages.page" [totalPages]="conversation.messages.totalPages" (pageChange)="messagePage($event)" />
          @if(!conversation.thread.canSend){<p class="mt-6 rounded bg-slate-100 p-4 text-sm leading-6">{{ language.text('This conversation is read-only. New messages require a submitted/reviewing application and two active participant accounts.','การสนทนานี้อ่านได้อย่างเดียว การส่งใหม่ต้องเป็นใบสมัครที่ส่งแล้วหรือกำลังพิจารณา และทั้งสองบัญชียังใช้งานได้') }}</p>}
          @if(store.pending()){<div role="status" class="mt-5 rounded border border-amber-300 bg-amber-50 p-4 text-sm leading-6"><p>{{ language.text('A send is pending confirmation. Retry keeps the same ID and text.','มีข้อความที่ยังยืนยันการส่งไม่ได้ การลองซ้ำจะใช้รหัสและข้อความเดิม') }}</p>@if(store.pendingStored()){<p>{{ language.text('This retry draft survives reloads in this browser session and clears on sign-out.','draft นี้ใช้ลองซ้ำได้หลังโหลดหน้าใหม่ใน session เบราว์เซอร์เดิม และล้างเมื่อออกจากระบบ') }}</p>}@else{<p>{{ language.text('Browser draft storage is unavailable. Retry on this page before reloading; a reload loses the retry ID.','ไม่สามารถเก็บ draft ในเบราว์เซอร์ได้ โปรดลองซ้ำในหน้านี้ก่อนโหลดหน้าใหม่ เพราะจะสูญเสียรหัสสำหรับลองส่งซ้ำ') }}</p>}<button class="mt-2 min-h-11 font-semibold text-blue-800 underline" [disabled]="store.sending()" (click)="store.askDiscard()">{{ language.text('Discard retry draft','ทิ้ง draft สำหรับลองส่งซ้ำ') }}</button></div>}
          @if(store.discardConfirm()){<section class="mt-4 rounded border border-amber-400 p-4" [attr.aria-label]="language.text('Confirm draft discard','ยืนยันการทิ้ง draft')"><p class="text-sm leading-6">{{ language.text('The message may already have been delivered. Refresh messages before discarding. This clears only the retry draft.','ข้อความอาจส่งสำเร็จไปแล้ว โปรดโหลดข้อความใหม่ก่อนทิ้ง draft การทิ้งจะล้างเฉพาะ draft สำหรับลองส่งซ้ำ') }}</p><div class="mt-3 flex flex-wrap gap-3"><button class="min-h-11 rounded border px-4 py-2" (click)="store.cancelDiscard()">{{ language.text('Keep retry draft','เก็บ draft ไว้') }}</button><button class="min-h-11 rounded bg-amber-800 px-4 py-2 text-white" (click)="store.discard()">{{ language.text('Confirm discard','ยืนยันทิ้ง draft') }}</button></div></section>}
          <form class="mt-6" (ngSubmit)="send()"><label class="grid gap-2 text-sm font-bold">{{ language.text('Message text','ข้อความที่ต้องการส่ง') }}<textarea name="message" rows="4" maxlength="2000" [ngModel]="store.draft()" (ngModelChange)="store.edit($event)" [readonly]="!!store.pending()" [disabled]="store.sending()||(!conversation.thread.canSend&&!store.pending())" class="min-w-0 rounded border p-3 font-normal"></textarea></label><p class="mt-2 text-xs text-slate-500">{{ store.draft().length }}/2000 · {{ language.text('Plain text only. No attachments.','ข้อความธรรมดาเท่านั้น ไม่รองรับไฟล์แนบ') }}</p><button class="mt-4 min-h-11 rounded bg-blue-800 px-5 py-2 font-bold text-white disabled:opacity-50" [disabled]="store.sending()||(!conversation.thread.canSend&&!store.pending())||!store.draft().trim()">{{ store.sending()?language.text('Sending…','กำลังส่ง…'):store.pending()?language.text('Retry same message','ลองส่งข้อความเดิมซ้ำ'):language.text('Send message','ส่งข้อความ') }}</button></form>
        }@else{<p class="text-sm text-slate-600">{{ language.text('Choose a conversation, or open Messages from an application.','เลือกการสนทนา หรือเปิดข้อความจากใบสมัคร') }}</p>}
        @if(store.actionError()){<p role="alert" class="mt-4 text-sm leading-6 text-red-800">{{ (store.actionError() | systemMessage) }}</p>}
        @if(store.notice()){<p role="status" class="mt-4 text-sm text-emerald-800">{{ (store.notice() | t) }}</p>}
      </section>
    </div>
  </main>`,
})
export class MessagesComponent {
  protected readonly store=inject(MessagesStore);protected readonly language=inject(LanguageService);
  private readonly auth=inject(AuthStore);private readonly route=inject(ActivatedRoute);private readonly router=inject(Router);
  private readonly params=toSignal(this.route.queryParamMap);
  protected readonly base=computed(()=>this.auth.isEmployer()?'/employer/messages':'/job-seeker/messages');
  protected readonly ownSender=computed(()=>this.auth.isEmployer()?'EMPLOYER':'CANDIDATE');
  protected readonly chronological=computed(()=>[...(this.store.conversation()?.messages.content??[])].reverse());
  constructor(){effect(()=>{const user=this.auth.user(),params=this.params(),employer=this.auth.isEmployer();if(!user||!params)return;untracked(()=>{this.store.configure(user.id,employer);void this.store.inbox(this.page(params.get('page')));const application=params.get('applicationId');if(application)void this.store.open(application,this.page(params.get('messagePage')));else this.store.close();});});}
  private page(value:string|null):number{const number=Number(value??0);return Number.isInteger(number)&&number>=0?number:0;}
  protected refresh():void{if(this.store.sending()||this.store.reading())return;void this.store.inbox(this.store.inboxPage());if(this.store.application())void this.store.open(this.store.application(),this.store.conversation()?.messages.page??0);}
  protected inboxPage(page:number):void{void this.router.navigate([],{relativeTo:this.route,queryParams:{page:page||null},queryParamsHandling:'merge'});}
  protected messagePage(page:number):void{void this.router.navigate([],{relativeTo:this.route,queryParams:{messagePage:page||null},queryParamsHandling:'merge'});}
  protected async send():Promise<void>{await this.store.send();if(!this.store.pending()&&!this.store.actionError())this.messagePage(0);}
  protected async markRead():Promise<void>{await this.store.markDisplayedRead();if(this.store.conversation()?.messages.page===0)this.messagePage(0);}
}
