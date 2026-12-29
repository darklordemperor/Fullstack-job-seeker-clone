import { Observable } from 'rxjs';
import { ApplicationMessage, Conversation, MessageInbox, PendingMessage } from '../messaging.model';
export interface MessagingRepositoryPort {
  inbox(employer:boolean,page:number):Observable<MessageInbox>;
  conversation(employer:boolean,application:string,page:number):Observable<Conversation>;
  send(employer:boolean,application:string,message:PendingMessage):Observable<ApplicationMessage>;
  read(employer:boolean,application:string,throughSequence:number):Observable<Conversation>;
}
