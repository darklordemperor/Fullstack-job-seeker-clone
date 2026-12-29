import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';
import { MessagingRepositoryPort } from '../domain/repositories/messaging.repository.port';
import { ApplicationMessage, Conversation, MessageInbox, PendingMessage } from '../domain/messaging.model';
import { ApiResponse } from './dto/api-response';
import { environment } from '../../environments/environment';

@Injectable({providedIn:'root'})
export class MessagingRepository implements MessagingRepositoryPort {
  private readonly http=inject(HttpClient);
  private prefix(employer:boolean):string{return environment.apiUrl+'/'+(employer?'employer':'job-seeker');}
  private thread(employer:boolean,application:string):string{return this.prefix(employer)+'/applications/'+encodeURIComponent(application)+'/messages';}
  inbox(employer:boolean,page:number){return this.http.get<ApiResponse<MessageInbox>>(this.prefix(employer)+'/messages',{params:{page,size:8}}).pipe(map(value=>value.data));}
  conversation(employer:boolean,application:string,page:number){return this.http.get<ApiResponse<Conversation>>(this.thread(employer,application),{params:{page,size:20}}).pipe(map(value=>value.data));}
  send(employer:boolean,application:string,message:PendingMessage){return this.http.post<ApiResponse<ApplicationMessage>>(this.thread(employer,application),{clientMessageId:message.id,body:message.body}).pipe(map(value=>value.data));}
  read(employer:boolean,application:string,throughSequence:number){return this.http.put<ApiResponse<Conversation>>(this.thread(employer,application)+'/read',{throughSequence}).pipe(map(value=>value.data));}
}
